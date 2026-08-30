# Hosting a React App with Dockerized Nginx

## 1. Purpose of This Approach

In this approach, **Nginx itself runs inside Docker**.

We do **not** need the Nginx installed on our Linux machine to serve this application.

The basic architecture is:

```text
React Source Code
        ↓
Docker Build
        ↓
Node.js Build Stage
        ↓
npm run build
        ↓
dist/
        ↓
Nginx Docker Image
        ↓
/usr/share/nginx/html
        ↓
Nginx serves static files
        ↓
Browser
```

The important idea is:

> Node.js is only used to build the React application. The final container contains Nginx and the generated static files.

---

# 2. What Happens to React in Production?

During development we normally run:

```bash
npm run dev
```

For Vite, this starts the Vite development server.

Architecture:

```text
Browser
   ↓
Vite Dev Server
   ↓
React Application
```

This is useful for development because we get:

- Hot reload
- Fast refresh
- Development error messages
- Development tooling

But we don't need the Vite development server to host the production application.

Instead, we build the application:

```bash
npm run build
```

Vite creates:

```text
dist/
├── index.html
├── assets/
│   ├── index-xxxxx.js
│   └── index-xxxxx.css
└── ...
```

At this point our React application has effectively become a collection of **static files**.

These static files can be served by Nginx.

---

# 3. Why Use Nginx?

Nginx is very good at serving static files such as:

```text
HTML
CSS
JavaScript
Images
Fonts
```

Our production React build contains exactly these types of files.

Therefore:

```text
React
   ↓
npm run build
   ↓
Static Files
   ↓
Nginx
   ↓
Browser
```

We don't need Node.js to serve them.

---

# 4. Project Structure

Assume we have a Vite React application:

```text
my-react-app/
│
├── public/
├── src/
│
├── package.json
├── package-lock.json
├── vite.config.ts
│
├── Dockerfile
├── docker-compose.yml
├── nginx.conf
└── .dockerignore
```

The important Docker/Nginx-related files are:

```text
Dockerfile
docker-compose.yml
nginx.conf
.dockerignore
```

---

# 5. First Test the React Application

Before introducing Docker or Nginx, make sure the React application works.

Install dependencies:

```bash
npm install
```

Start development server:

```bash
npm run dev
```

Then test the production build:

```bash
npm run build
```

After running this command, Vite should create:

```text
dist/
```

Check it:

```bash
ls dist
```

We should see something similar to:

```text
assets
index.html
```

This `dist` directory is what eventually needs to be served by Nginx.

---

# 6. Create the Nginx Configuration

Create:

```bash
touch nginx.conf
```

Add:

```nginx
server {
    listen 80;

    server_name localhost;

    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

---

# 7. Understanding the Nginx Configuration

## `listen 80`

```nginx
listen 80;
```

This means:

> Nginx inside the Docker container listens on port 80.

Later Docker will map a host port to this container port.

For example:

```text
localhost:8080
       ↓
Docker
       ↓
container:80
       ↓
Nginx
```

---

## `server_name localhost`

```nginx
server_name localhost;
```

For local practice, we can use `localhost`.

In a real production environment this might instead be:

```nginx
server_name example.com;
```

---

# 8. Nginx Root Directory

We configure:

```nginx
root /usr/share/nginx/html;
```

The official Nginx Docker image uses:

```text
/usr/share/nginx/html
```

as its normal static website directory.

Therefore we want our React build to eventually exist here:

```text
/usr/share/nginx/html/
├── index.html
└── assets/
```

This is similar to using:

```text
/var/www/html
```

with a locally installed Nginx.

Conceptually:

```text
Local Nginx

/var/www/html
      ↓
static website


Docker Nginx

/usr/share/nginx/html
      ↓
static website
```

---

# 9. Why `try_files` Is Important for React Router

We use:

```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

This is extremely important for a React Single Page Application using React Router.

Suppose React has:

```text
/
/about
/contact
/users/10
```

If we navigate normally inside React:

```text
Home
 ↓
About
```

React Router handles the navigation.

But suppose we directly enter:

```text
http://localhost:8080/about
```

Nginx receives:

```text
/about
```

Without special configuration, Nginx may try to find:

```text
/usr/share/nginx/html/about
```

But there is no actual `about` file.

Our build normally contains:

```text
index.html
assets/
```

Therefore Nginx could return:

```text
404 Not Found
```

This is where:

```nginx
try_files $uri $uri/ /index.html;
```

helps.

It basically means:

```text
Request: /about

Does /about file exist?
        ↓
       No

Does /about/ directory exist?
        ↓
       No

Then return:
index.html
```

The browser loads:

```text
index.html
```

React starts.

React Router reads:

```text
/about
```

and renders:

```text
<About />
```

So the complete flow becomes:

```text
Browser requests /about
          ↓
        Nginx
          ↓
No physical /about file
          ↓
Return index.html
          ↓
React starts
          ↓
React Router sees /about
          ↓
Render About component
```

---

# 10. Create the Dockerfile

Create:

```bash
touch Dockerfile
```

Add:

```dockerfile
# -------------------------
# Stage 1: Build React App
# -------------------------

FROM node:22-alpine AS build

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build


# -------------------------
# Stage 2: Nginx
# -------------------------

FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

This is called a **multi-stage Docker build**.

---

# 11. Stage 1 — Build React

The first stage starts with:

```dockerfile
FROM node:22-alpine AS build
```

We need Node.js because building React requires Node/npm.

We give this stage the name:

```text
build
```

That allows us to reference it later.

---

# 12. Set Working Directory

```dockerfile
WORKDIR /app
```

Docker creates/uses:

```text
/app
```

inside the container.

After this, subsequent commands operate from:

```text
/app
```

---

# 13. Copy package.json First

```dockerfile
COPY package*.json ./
```

This copies files such as:

```text
package.json
package-lock.json
```

into:

```text
/app
```

We intentionally copy these before the source code because Docker can cache dependency installation.

---

# 14. Install Dependencies

```dockerfile
RUN npm ci
```

This installs dependencies using `package-lock.json`.

For reproducible Docker/CI builds, `npm ci` is generally preferable when a valid lockfile exists.

After this:

```text
/app/
├── package.json
├── package-lock.json
└── node_modules/
```

---

# 15. Copy React Source

```dockerfile
COPY . .
```

Now Docker copies the project into:

```text
/app
```

Conceptually:

```text
Our computer

my-react-app/
├── src
├── public
├── package.json
└── vite.config.ts

           ↓ COPY

Docker build container

/app/
├── src
├── public
├── package.json
└── vite.config.ts
```

---

# 16. Build React

```dockerfile
RUN npm run build
```

Vite builds the production application.

Result:

```text
/app/dist/
├── index.html
└── assets/
```

At this point Stage 1 has completed its purpose.

---

# 17. Stage 2 — Start From Nginx

Now something very important happens.

```dockerfile
FROM nginx:alpine
```

Docker starts a **new stage**.

We are no longer extending the Node image.

Conceptually:

```text
Stage 1

node:22-alpine

/app
├── node_modules
├── src
├── package.json
└── dist
```

Then:

```text
Stage 2

nginx:alpine
```

This final stage does not automatically contain:

```text
Node.js
npm
src/
node_modules/
```

We only copy what we actually need.

---

# 18. Copy Our Nginx Configuration

```dockerfile
COPY nginx.conf /etc/nginx/conf.d/default.conf
```

Our project contains:

```text
nginx.conf
```

Docker copies it into:

```text
/etc/nginx/conf.d/default.conf
```

inside the Nginx container.

Therefore Nginx uses our configuration.

---

# 19. Copy React Build From Previous Stage

This is one of the most important lines:

```dockerfile
COPY --from=build /app/dist /usr/share/nginx/html
```

Remember Stage 1 was named:

```dockerfile
AS build
```

So:

```text
--from=build
```

means:

> Copy something from the previous `build` stage.

We copy:

```text
/app/dist
```

to:

```text
/usr/share/nginx/html
```

Therefore:

```text
Node Build Container

/app/dist/
├── index.html
└── assets/
          │
          │ COPY
          ↓
Nginx Container

/usr/share/nginx/html/
├── index.html
└── assets/
```

This is the heart of the whole setup.

---

# 20. Why Node Is Not Needed in the Final Container

Node was required for:

```text
npm install
npm run build
```

But after building React, we only need:

```text
HTML
CSS
JavaScript
Images
Fonts
```

Nginx can serve those directly.

Therefore:

```text
Node
 ↓
Build React
 ↓
Create dist
 ↓
Copy dist
 ↓
Throw away Node build stage
 ↓
Final Nginx image
```

This keeps the runtime architecture simpler.

---

# 21. Expose Port 80

```dockerfile
EXPOSE 80
```

This documents that the containerized application expects to listen on:

```text
80
```

However, `EXPOSE` itself does **not** publish the port to our computer.

We still need:

```bash
-p 8080:80
```

or a Compose `ports` mapping.

---

# 22. Why `daemon off`

We use:

```dockerfile
CMD ["nginx", "-g", "daemon off;"]
```

Normally Nginx can run as a background daemon.

Docker containers need their main process to remain running in the foreground.

Therefore:

```text
daemon off
```

keeps Nginx running as the foreground process.

Conceptually:

```text
Docker Container
      ↓
Nginx foreground process
      ↓
Container stays alive
```

---

# 23. Create `.dockerignore`

Create:

```bash
touch .dockerignore
```

Example:

```text
node_modules
dist
.git
.gitignore
README.md
```

The most important entries are:

```text
node_modules
dist
.git
```

Why?

We don't want to send our local:

```text
node_modules
```

to Docker.

Docker installs dependencies itself:

```dockerfile
RUN npm ci
```

Similarly, Docker generates its own production build:

```dockerfile
RUN npm run build
```

so the local `dist` isn't required in the build context.

---

# 24. Build the Docker Image

Run from the React project root:

```bash
docker build -t react-nginx-app .
```

Here:

```text
docker build
```

means build an image.

```text
-t react-nginx-app
```

gives the image a name.

The final:

```text
.
```

means:

> Use my current directory as the Docker build context.

Docker performs approximately:

```text
Read Dockerfile
      ↓
Create Node build stage
      ↓
npm ci
      ↓
Copy source
      ↓
npm run build
      ↓
Create dist
      ↓
Create Nginx stage
      ↓
Copy nginx.conf
      ↓
Copy dist
      ↓
Create final Docker image
```

---

# 25. Check the Image

Run:

```bash
docker images
```

Example:

```text
REPOSITORY          TAG
react-nginx-app     latest
```

---

# 26. Run the Container

Run:

```bash
docker run -d \
  --name react-nginx \
  -p 8080:80 \
  react-nginx-app
```

Breaking it down:

```text
docker run
```

Create/run a container.

```text
-d
```

Run in detached/background mode.

```text
--name react-nginx
```

Container name.

```text
-p 8080:80
```

Port mapping.

```text
react-nginx-app
```

Image to run.

---

# 27. Understanding `8080:80`

This is very important.

```text
8080:80
```

means:

```text
HOST : CONTAINER
```

Therefore:

```text
8080 = our Linux machine
80   = Docker container
```

Architecture:

```text
Browser
   ↓
localhost:8080
   ↓
Linux port 8080
   ↓
Docker port mapping
   ↓
Container port 80
   ↓
Nginx
```

Therefore we visit:

```text
http://localhost:8080
```

---

# 28. Open From Linux Terminal

We can open the site using:

```bash
xdg-open http://localhost:8080
```

---

# 29. Check Running Containers

```bash
docker ps
```

We should see something similar to:

```text
CONTAINER ID   IMAGE              PORTS
xxxx           react-nginx-app    0.0.0.0:8080->80/tcp
```

The important part is:

```text
8080->80
```

---

# 30. Inspect the Nginx Container

One of the best ways to understand this setup is to enter the container.

Run:

```bash
docker exec -it react-nginx sh
```

Now our terminal is inside the container.

Check:

```bash
pwd
```

Then inspect the Nginx static directory:

```bash
ls /usr/share/nginx/html
```

We should see:

```text
index.html
assets
```

These are our React build files.

---

# 31. Inspect the Nginx Configuration Inside Docker

While inside the container:

```bash
cat /etc/nginx/conf.d/default.conf
```

We should see:

```nginx
server {
    listen 80;

    server_name localhost;

    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

This proves that our local:

```text
nginx.conf
```

was copied into the container.

Exit:

```bash
exit
```

---

# 32. Test React Router

Suppose the React application contains:

```text
/
/about
/contact
```

Open:

```text
http://localhost:8080
```

Navigate to:

```text
/about
```

Refresh.

It should continue working.

Now directly enter:

```text
http://localhost:8080/about
```

It should also work.

This confirms that:

```nginx
try_files $uri $uri/ /index.html;
```

is working correctly.

---

# 33. Stop the Container

```bash
docker stop react-nginx
```

The website will no longer be available.

---

# 34. Start It Again

```bash
docker start react-nginx
```

Because the container already exists, we don't need another `docker run`.

---

# 35. Remove the Container

```bash
docker rm -f react-nginx
```

`-f` forces Docker to stop and remove the container if necessary.

---

# 36. Remove the Image

```bash
docker rmi react-nginx-app
```

This removes the built image.

---

# 37. Using Docker Compose

Instead of repeatedly writing:

```bash
docker run -d --name react-nginx -p 8080:80 react-nginx-app
```

we can define the configuration using Docker Compose.

Create:

```bash
touch docker-compose.yml
```

Add:

```yaml
services:

  frontend:

    build:
      context: .
      dockerfile: Dockerfile

    container_name: react-nginx

    ports:
      - "8080:80"

    restart: unless-stopped
```

---

# 38. Understanding Docker Compose

## Build Context

```yaml
build:
  context: .
  dockerfile: Dockerfile
```

This tells Docker:

```text
Use current directory
        ↓
Find Dockerfile
        ↓
Build image
```

---

## Container Name

```yaml
container_name: react-nginx
```

Our container will be named:

```text
react-nginx
```

---

## Port Mapping

```yaml
ports:
  - "8080:80"
```

Again:

```text
HOST : CONTAINER

8080 : 80
```

So:

```text
Browser
   ↓
localhost:8080
   ↓
Docker
   ↓
Nginx:80
```

---

# 39. Start With Docker Compose

Run:

```bash
docker compose up --build -d
```

Meaning:

```text
docker compose up
```

Create/start the services.

```text
--build
```

Build/rebuild the image.

```text
-d
```

Run in background.

---

# 40. Check Compose Containers

```bash
docker compose ps
```

---

# 41. View Logs

```bash
docker compose logs
```

Follow logs continuously:

```bash
docker compose logs -f
```

Press:

```text
Ctrl + C
```

to stop following the logs.

---

# 42. Stop and Remove Compose Containers

```bash
docker compose down
```

This stops and removes containers created by Compose.

The built image may remain.

---

# 43. What Happens When React Code Changes?

Suppose we modify:

```text
src/App.tsx
```

The currently running Nginx container does not automatically receive that source change.

Remember:

```text
React Source
     ↓
npm run build
     ↓
dist
     ↓
Docker image
     ↓
Nginx
```

Therefore after changing production source code, rebuild:

```bash
docker compose up --build -d
```

This creates a new React production build and updates the container.

This is different from:

```bash
npm run dev
```

where Vite provides hot reload.

---

# 44. Local Nginx vs Dockerized Nginx

These are completely separate Nginx installations.

Our Linux machine might have:

```text
Linux
│
├── Nginx installed using apt
│
│   ├── /etc/nginx/
│   └── /var/www/html/
│
└── Docker
    │
    └── React Container
        │
        ├── Nginx
        ├── /etc/nginx/
        └── /usr/share/nginx/html/
```

The Docker Nginx does not automatically use the host machine's:

```text
/etc/nginx
```

and it does not automatically use:

```text
/var/www/html
```

Docker provides isolation.

---

# 45. Can Local Nginx and Docker Nginx Run Together?

Yes.

For example:

```text
Local Nginx

localhost:80
```

and:

```text
Dockerized Nginx

localhost:8080
```

can run at the same time.

Why?

Because the host ports are different.

```text
Linux host
│
├── :80
│    ↓
│   Local Nginx
│
└── :8080
     ↓
    Docker
     ↓
    Container :80
     ↓
    Dockerized Nginx
```

Inside Docker, Nginx still listens on:

```text
80
```

but Docker exposes it externally as:

```text
8080
```

---

# 46. Why Can't Both Use Host Port 80?

Suppose local Nginx already uses:

```text
localhost:80
```

Then this would fail:

```yaml
ports:
  - "80:80"
```

because host port 80 is already occupied.

Instead use:

```yaml
ports:
  - "8080:80"
```

Now there is no conflict.

---

# 47. Difference From Locally Hosted React With Nginx

## Approach 1 — Locally Installed Nginx

We manually do:

```text
React project
     ↓
npm run build
     ↓
dist/
     ↓
Copy files manually
     ↓
/var/www/html
     ↓
Local Nginx
     ↓
Browser
```

Example:

```bash
npm run build
sudo cp -r dist/* /var/www/html/
```

---

## Approach 2 — Dockerized Nginx

Docker does everything:

```text
React Source
     ↓
docker build
     ↓
Node Build Stage
     ↓
npm run build
     ↓
dist
     ↓
COPY --from=build
     ↓
Nginx Image
     ↓
/usr/share/nginx/html
     ↓
Browser
```

We don't manually move the `dist` files.

---

# 48. The Most Important Dockerfile Line

If years later I forget everything, remember this line:

```dockerfile
COPY --from=build /app/dist /usr/share/nginx/html
```

It connects the two stages.

```text
Node Stage

/app/dist
     │
     │
     │ COPY
     ▼

Nginx Stage

/usr/share/nginx/html
```

Node creates the website.

Nginx serves the website.

---

# 49. Development vs Production Mental Model

### Development

```text
React Source
     ↓
Vite Dev Server
     ↓
localhost:5173
     ↓
Browser
```

Command:

```bash
npm run dev
```

Used while coding.

---

### Production With Dockerized Nginx

```text
React Source
     ↓
Node Docker Stage
     ↓
npm run build
     ↓
Static Files
     ↓
Nginx Docker Stage
     ↓
Browser
```

Used to serve the compiled application.

---

# 50. Complete Final Configuration

## Dockerfile

```dockerfile
FROM node:22-alpine AS build

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build


FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

---

## nginx.conf

```nginx
server {
    listen 80;

    server_name localhost;

    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

---

## docker-compose.yml

```yaml
services:

  frontend:

    build:
      context: .
      dockerfile: Dockerfile

    container_name: react-nginx

    ports:
      - "8080:80"

    restart: unless-stopped
```

---

## .dockerignore

```text
node_modules
dist
.git
.gitignore
README.md
```

---

# 51. Commands Cheat Sheet

Build manually:

```bash
docker build -t react-nginx-app .
```

Run:

```bash
docker run -d \
  --name react-nginx \
  -p 8080:80 \
  react-nginx-app
```

Check:

```bash
docker ps
```

Logs:

```bash
docker logs react-nginx
```

Enter container:

```bash
docker exec -it react-nginx sh
```

Check React files:

```bash
ls /usr/share/nginx/html
```

Check Nginx config:

```bash
cat /etc/nginx/conf.d/default.conf
```

Stop:

```bash
docker stop react-nginx
```

Start:

```bash
docker start react-nginx
```

Remove:

```bash
docker rm -f react-nginx
```

With Compose:

```bash
docker compose up --build -d
```

Check:

```bash
docker compose ps
```

Logs:

```bash
docker compose logs -f
```

Stop/remove:

```bash
docker compose down
```

---

# 52. Final Mental Model

If I come back to these notes years later, this is the main concept to remember:

```text
                    BUILD TIME
                    ──────────

React Source Code
       │
       ▼
Node Docker Image
       │
       │ npm ci
       │ npm run build
       ▼
    /app/dist
       │
       │
       │ COPY --from=build
       ▼


                    RUNTIME
                    ───────

Nginx Docker Image
       │
       ▼
/usr/share/nginx/html
       │
       ├── index.html
       └── assets/
       │
       ▼
     Nginx :80
       │
       ▼
Docker port mapping
       │
       │ 8080:80
       ▼
localhost:8080
       │
       ▼
     Browser
       │
       ▼
React Application
```

The sentence to remember is:

> **Node builds the React application, Docker copies the generated `dist` files into an Nginx image, and Nginx serves those static files to the browser. Node is not needed in the final runtime container.**

And for React Router, remember:

```nginx
try_files $uri $uri/ /index.html;
```

because:

> **Nginx serves files, but React Router handles frontend routes. Unknown frontend routes must fall back to `index.html` so React Router gets a chance to handle them.**

That is the complete idea behind **hosting a React application with Dockerized Nginx**.
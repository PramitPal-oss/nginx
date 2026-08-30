# Nginx Reverse Proxy + Load Balancer with Multiple Docker Containers

## 1. What are we trying to build?

Suppose we have one Node.js/Express application.

Instead of running only one instance:

```text
Node App
Port 4000
```

we run multiple copies of the same application:

```text
APP1
APP2
APP3
```

Each container internally runs on:

```text
4000
```

From the host machine, they may be exposed as:

```text
localhost:4001 → APP1:4000
localhost:4002 → APP2:4000
localhost:4003 → APP3:4000
```

Then we put **Nginx in front of all three**.

The final architecture is:

```text
                         User / Browser
                              |
                              |
                    http://localhost:8080
                              |
                              v
                    +-------------------+
                    |       NGINX       |
                    | Reverse Proxy     |
                    | Load Balancer     |
                    +---------+---------+
                              |
                  +-----------+-----------+
                  |           |           |
                  v           v           v
               +------+    +------+    +------+
               | APP1 |    | APP2 |    | APP3 |
               |:4000 |    |:4000 |    |:4000 |
               +------+    +------+    +------+
```

The user does **not need to know that three backend servers exist**.

The user only knows:

```text
http://localhost:8080
```

Nginx decides which backend should receive each request.

---

## 2. Why run multiple backend servers?

Imagine one Node.js server receives a lot of traffic.

Instead of:

```text
1000 requests
      |
      v
   APP1
```

we can distribute requests:

```text
1000 requests
      |
      v
    Nginx
   /  |  \
  /   |   \
APP1 APP2 APP3
```

Possible benefits:

- More capacity
- Better availability
- Traffic distribution
- Easier scaling
- One backend can fail while others continue serving traffic

This is one of the main reasons load balancers exist.

---

## 3. Reverse Proxy vs Load Balancer

### Reverse Proxy

A reverse proxy receives a request from a client and forwards it to another server.

```text
Browser
   |
   | localhost:8080
   v
 Nginx
   |
   v
APP1:4000
```

The browser talks to Nginx.

Nginx talks to the backend.

The browser does not directly communicate with the backend container.

So:

```text
Nginx = Reverse Proxy
```

### Load Balancer

When Nginx has multiple backend servers:

```text
APP1
APP2
APP3
```

and distributes requests among them, Nginx is also acting as a:

```text
Load Balancer
```

Therefore Nginx is doing two jobs:

```text
Nginx
 ├── Reverse Proxy
 └── Load Balancer
```

---

## 4. Docker Compose Setup

```yaml
services:

  app1:
    build:
      context: .
      dockerfile: Docker/Dockerfile.dev
      target: production

    ports:
      - "4001:4000"

    environment:
      - PORT=4000
      - APP_NAME=APP1


  app2:
    build:
      context: .
      dockerfile: Docker/Dockerfile.dev
      target: production

    ports:
      - "4002:4000"

    environment:
      - PORT=4000
      - APP_NAME=APP2


  app3:
    build:
      context: .
      dockerfile: Docker/Dockerfile.dev
      target: production

    ports:
      - "4003:4000"

    environment:
      - PORT=4000
      - APP_NAME=APP3


  nginx:
    build:
      context: .
      dockerfile: Docker/Dockerfile.prod
      target: nginx

    ports:
      - "8080:80"

    depends_on:
      - app1
      - app2
      - app3
```

---

## 5. Understanding Docker Port Mapping

Take:

```yaml
ports:
  - "4001:4000"
```

The format is:

```text
HOST_PORT:CONTAINER_PORT
```

Therefore:

```text
4001:4000
```

means:

```text
My Linux machine            Docker container

localhost:4001 -----------> APP1:4000
```

Similarly:

```text
localhost:4002 -----------> APP2:4000
localhost:4003 -----------> APP3:4000
```

For Nginx:

```yaml
ports:
  - "8080:80"
```

means:

```text
localhost:8080 -----------> nginx container :80
```

Therefore visit:

```text
http://localhost:8080
```

not:

```text
http://localhost:80
```

---

## 6. Docker Internal Networking

Docker Compose automatically creates a network for the services.

All services join that network:

```text
app1
app2
app3
nginx
```

They can communicate using their **service names**.

Therefore Nginx can use:

```nginx
server app1:4000;
server app2:4000;
server app3:4000;
```

Docker provides internal DNS.

Conceptually:

```text
app1 → IP address of APP1 container
app2 → IP address of APP2 container
app3 → IP address of APP3 container
```

Docker resolves those names automatically.

---

## 7. Why Not Use `localhost:4001` Inside Nginx?

Inside the Nginx container:

```text
localhost
```

means:

```text
the Nginx container itself
```

It does **not** mean your Linux host machine.

So this would be wrong:

```nginx
server localhost:4001;
server localhost:4002;
server localhost:4003;
```

Instead use Docker DNS:

```nginx
server app1:4000;
server app2:4000;
server app3:4000;
```

---

## 8. Host Ports vs Container Ports

From your Linux machine:

```text
localhost:4001
localhost:4002
localhost:4003
```

Between containers:

```text
app1:4000
app2:4000
app3:4000
```

Host view:

```text
localhost:4001
      |
      v
   APP1:4000

localhost:4002
      |
      v
   APP2:4000

localhost:4003
      |
      v
   APP3:4000
```

Nginx view:

```text
NGINX CONTAINER
      |
      +------> app1:4000
      |
      +------> app2:4000
      |
      +------> app3:4000
```

Nginx does **not need host ports 4001, 4002, and 4003**.

Those host ports are useful while learning because they let you test each backend directly.

---

## 9. Nginx Dockerfile

```dockerfile
FROM nginx:alpine AS nginx

COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

### `FROM nginx:alpine AS nginx`

Uses the official lightweight Nginx image.

`AS nginx` names the build stage.

This matches:

```yaml
target: nginx
```

in Docker Compose.

### Copy Nginx Configuration

```dockerfile
COPY nginx.conf /etc/nginx/nginx.conf
```

Because our config contains:

```nginx
worker_processes
events
http
```

it is a **complete main Nginx configuration**, so it belongs at:

```text
/etc/nginx/nginx.conf
```

A file copied to:

```text
/etc/nginx/conf.d/default.conf
```

should normally contain configuration that belongs inside the `http` context, such as `server` blocks.

---

## 10. Complete Nginx Configuration

```nginx
worker_processes auto;

events {
    worker_connections 1024;
}

http {

    include /etc/nginx/mime.types;

    log_format main '$remote_addr - $remote_user [$time_local] '
                    '"$request" $status $body_bytes_sent '
                    '"$http_referer" "$http_user_agent" '
                    'upstream=$upstream_addr '
                    'upstream_status=$upstream_status '
                    'request_time=$request_time';

    access_log /dev/stdout main;
    error_log /dev/stderr warn;


    upstream nodejs_cluster {

        least_conn;

        server app1:4000;
        server app2:4000;
        server app3:4000;
    }


    server {

        listen 80;

        server_name localhost;


        location / {

            proxy_pass http://nodejs_cluster;

            proxy_set_header Host $host;

            proxy_set_header X-Real-IP $remote_addr;

            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }
}
```

---

## 11. `worker_processes`

```nginx
worker_processes auto;
```

Nginx uses worker processes to handle requests.

Conceptually:

```text
Nginx master process
       |
       +-- Worker
       +-- Worker
       +-- Worker
       +-- Worker
```

The master process manages Nginx.

Workers handle client connections.

Using:

```nginx
worker_processes auto;
```

lets Nginx choose an appropriate number of workers based on available CPU resources.

---

## 12. `events`

```nginx
events {
    worker_connections 1024;
}
```

The `events` block controls connection handling.

### `worker_connections`

```nginx
worker_connections 1024;
```

This roughly means each Nginx worker can maintain up to 1024 connections.

Remember:

```text
worker_processes
        ↓
number of workers

worker_connections
        ↓
connections each worker can handle
```

Connections and HTTP requests are not exactly the same thing.

---

## 13. `http` Block

```nginx
http {
}
```

Most HTTP-related configuration belongs here.

Examples:

```text
http
 ├── MIME types
 ├── logging
 ├── upstream servers
 ├── server blocks
 ├── proxy settings
 └── locations
```

---

## 14. MIME Types

```nginx
include /etc/nginx/mime.types;
```

This tells Nginx about file content types.

Examples:

```text
.html → text/html
.css  → text/css
.js   → application/javascript
.png  → image/png
```

This is especially useful when Nginx serves static files directly.

---

## 15. `upstream`

```nginx
upstream nodejs_cluster {

    least_conn;

    server app1:4000;
    server app2:4000;
    server app3:4000;
}
```

An `upstream` defines a group of backend servers.

The group name is:

```text
nodejs_cluster
```

Conceptually:

```text
nodejs_cluster
       |
       +--- app1:4000
       |
       +--- app2:4000
       |
       +--- app3:4000
```

Later we can send requests to the group using:

```nginx
proxy_pass http://nodejs_cluster;
```

---

## 16. Why `app1:4000` Works

`app1`, `app2`, and `app3` are Docker Compose service names.

Docker's internal DNS resolves:

```text
app1
app2
app3
```

to their current container IP addresses.

Conceptually:

```text
app1
 ↓
172.x.x.2

app2
 ↓
172.x.x.3

app3
 ↓
172.x.x.4
```

Do not hardcode container IP addresses because they may change.

Use service names instead.

---

## 17. `least_conn`

```nginx
least_conn;
```

This tells Nginx to send the next request to the backend with the fewest active connections.

Example:

```text
APP1 = 8 active connections
APP2 = 2 active connections
APP3 = 5 active connections
```

The next request would normally go to:

```text
APP2
```

because it currently has the fewest active connections.

---

## 18. Round Robin

If you remove:

```nginx
least_conn;
```

Nginx uses round robin by default.

Example:

```nginx
upstream nodejs_cluster {
    server app1:4000;
    server app2:4000;
    server app3:4000;
}
```

Requests may look approximately like:

```text
Request 1 → APP1
Request 2 → APP2
Request 3 → APP3
Request 4 → APP1
Request 5 → APP2
```

Round robin is often easier to observe while learning.

---

## 19. `server` Block

```nginx
server {
}
```

A `server` block defines one virtual HTTP server.

Think of it as:

> When a request comes to this address and port, what should Nginx do?

---

## 20. `listen 80`

```nginx
listen 80;
```

This means Nginx listens on port 80 **inside the container**.

Docker Compose says:

```yaml
ports:
  - "8080:80"
```

Therefore:

```text
Browser
   |
localhost:8080
   |
Docker port mapping
   |
   v
Nginx container :80
```

These settings must agree.

---

## 21. The Port Mistake We Originally Had

Incorrect:

```nginx
listen 8080;
```

with:

```yaml
ports:
  - "8080:80"
```

Docker was forwarding:

```text
host 8080
   ↓
container 80
```

but Nginx was listening on:

```text
container 8080
```

Correct:

```yaml
ports:
  - "8080:80"
```

and:

```nginx
listen 80;
```

---

## 22. `server_name`

```nginx
server_name localhost;
```

This tells Nginx which hostname this server block is for.

Locally:

```text
http://localhost:8080
```

In production it could be:

```nginx
server_name api.example.com;
```

or:

```nginx
server_name example.com;
```

---

## 23. `location /`

```nginx
location / {
}
```

This matches requests beginning with `/`.

Examples:

```text
/
/about
/products
/api/users
/api/contact
```

Unless a more specific location takes precedence, all of these match `location /`.

---

## 24. `proxy_pass`

```nginx
proxy_pass http://nodejs_cluster;
```

This is the key reverse-proxy instruction.

It means:

> Forward this request to one backend server in `nodejs_cluster`.

Flow:

```text
Browser
   |
   v
Nginx
   |
proxy_pass
   |
   v
nodejs_cluster
   |
   +---- APP1
   +---- APP2
   +---- APP3
```

This is what makes Nginx a reverse proxy.

---

## 25. Proxy Headers

```nginx
proxy_set_header Host $host;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
```

Because traffic now flows:

```text
Client → Nginx → Node
```

the backend would otherwise see Nginx as the direct network client.

These headers preserve information about the original request.

---

## 26. `Host`

```nginx
proxy_set_header Host $host;
```

Passes the original requested hostname to the backend.

For example:

```text
example.com
```

can still be visible to the backend.

---

## 27. `X-Real-IP`

```nginx
proxy_set_header X-Real-IP $remote_addr;
```

Passes the client's IP address to the backend.

Conceptually:

```text
Client IP
192.168.1.20
      |
      v
Nginx
      |
      v
Node
```

Nginx sends:

```text
X-Real-IP: 192.168.1.20
```

---

## 28. `X-Forwarded-For`

```nginx
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
```

Maintains a chain of IP addresses for clients and proxies.

Example:

```text
Client
  |
Proxy A
  |
Nginx
  |
Node
```

The header could conceptually contain:

```text
X-Forwarded-For: client-ip, proxy-a-ip
```

---

## 29. `X-Forwarded-Proto`

```nginx
proxy_set_header X-Forwarded-Proto $scheme;
```

Tells the backend whether the original request used:

```text
http
```

or:

```text
https
```

This is important when HTTPS terminates at Nginx.

Example:

```text
Browser
    |
   HTTPS
    |
    v
 Nginx
    |
 HTTP internally
    |
    v
 Node
```

Node may receive an HTTP connection internally, but Nginx can tell it:

```text
X-Forwarded-Proto: https
```

---

## 30. Full Request Flow

When we run:

```bash
curl http://localhost:8080/api/contact
```

the journey is:

```text
1. curl sends request to localhost:8080
                  |
                  v

2. Docker sees:
       8080:80

                  |
                  v

3. Docker forwards request to Nginx port 80

                  |
                  v

4. Nginx matches:

       server {
           listen 80;
       }

                  |
                  v

5. Request matches:

       location /

                  |
                  v

6. Nginx sees:

       proxy_pass http://nodejs_cluster;

                  |
                  v

7. Nginx checks:

       upstream nodejs_cluster

                  |
                  v

8. least_conn chooses:

       APP1 / APP2 / APP3

                  |
                  v

9. Request reaches Express

                  |
                  v

10. Express sends response

                  |
                  v

11. Nginx receives response

                  |
                  v

12. Nginx sends response back to client
```

---

## 31. Backend Setup

In Node:

```ts
const PORT = Number(process.env.PORT) || 3000;

const APP_NAME = process.env.APP_NAME;
```

Compose gives each container its own name:

```yaml
app1:
  environment:
    - PORT=4000
    - APP_NAME=APP1
```

```yaml
app2:
  environment:
    - PORT=4000
    - APP_NAME=APP2
```

```yaml
app3:
  environment:
    - PORT=4000
    - APP_NAME=APP3
```

All containers run the same application.

Only the environment variable differs:

```text
APP1
APP2
APP3
```

This is useful for seeing which instance handled a request.

---

## 32. Add Backend Request Logging

Add this before routes:

```ts
app.use((req, res, next) => {

  const start = Date.now();

  res.on('finish', () => {

    const duration = Date.now() - start;

    console.log(
      `[${APP_NAME}] ${req.method} ${req.originalUrl} → ${res.statusCode} (${duration}ms)`
    );

  });

  next();
});
```

Example log:

```text
[APP2] GET / → 200 (3ms)
```

For an API request:

```text
[APP1] POST /api/contact → 200 (4ms)
```

This is direct evidence that different backend containers are processing requests.

---

## 33. Why `res.on('finish')`?

You could log immediately:

```ts
console.log(req.method, req.url);
```

but at that point you do not yet know:

```text
response status
request duration
```

Using:

```ts
res.on('finish', ...)
```

runs the log after the response has finished.

Then you can log:

```text
[APP3] GET /users → 200 (7ms)
```

---

## 34. Get Backend Logs

APP1:

```bash
docker compose logs -f app1
```

APP2:

```bash
docker compose logs -f app2
```

APP3:

```bash
docker compose logs -f app3
```

All three:

```bash
docker compose logs -f app1 app2 app3
```

`-f` means:

```text
follow
```

It keeps listening for new logs, similar to:

```bash
tail -f
```

---

## 35. View the Whole Request Journey

Use:

```bash
docker compose logs -f nginx app1 app2 app3
```

You might see:

```text
nginx | GET /api/users ... upstream=172.20.0.4:4000
app2  | [APP2] GET /api/users → 200 (3ms)
```

This lets you see:

```text
Nginx:
"I forwarded the request"

Backend:
"I processed the request"
```

---

## 36. Nginx Access Logging

```nginx
access_log /dev/stdout main;
```

Docker works best when applications write logs to:

```text
stdout
stderr
```

Docker captures them automatically.

Then:

```bash
docker compose logs nginx
```

shows the logs.

---

## 37. Nginx Error Logging

```nginx
error_log /dev/stderr warn;
```

Errors go to:

```text
stderr
```

Examples include:

```text
backend unavailable
connection refused
upstream timeout
configuration problem
```

View them with:

```bash
docker compose logs nginx
```

---

## 38. Custom Nginx Log Format

```nginx
log_format main '$remote_addr - $remote_user [$time_local] '
                '"$request" $status $body_bytes_sent '
                '"$http_referer" "$http_user_agent" '
                'upstream=$upstream_addr '
                'upstream_status=$upstream_status '
                'request_time=$request_time';
```

### `$remote_addr`

IP address connecting to Nginx.

### `$time_local`

Time when the request reached Nginx.

### `$request`

Example:

```text
GET /api/users HTTP/1.1
```

### `$status`

HTTP response status.

Examples:

```text
200
201
400
404
500
502
```

### `$body_bytes_sent`

Number of response-body bytes sent to the client.

### `$upstream_addr`

Very useful for load balancing.

Example:

```text
upstream=172.20.0.3:4000
```

It tells you which backend Nginx selected.

### `$upstream_status`

Status returned by the backend.

Example:

```text
upstream_status=200
```

### `$request_time`

Total time Nginx spent processing the request.

Example:

```text
request_time=0.004
```

Approximately 4 milliseconds.

---

## 39. Testing Each Backend Directly

Because the services expose host ports, we can test them individually.

APP1:

```bash
curl http://localhost:4001
```

APP2:

```bash
curl http://localhost:4002
```

APP3:

```bash
curl http://localhost:4003
```

These requests bypass Nginx completely.

```text
curl localhost:4001
       |
       +------------------> APP1
```

---

## 40. Testing Through Nginx

```bash
curl http://localhost:8080
```

Flow:

```text
curl
 |
 v
Nginx
 |
 +------ APP1
 |
 +------ APP2
 |
 +------ APP3
```

Run several times:

```bash
curl http://localhost:8080
curl http://localhost:8080
curl http://localhost:8080
curl http://localhost:8080
```

Watch:

```bash
docker compose logs -f app1 app2 app3
```

You may see:

```text
app1 | [APP1] GET / → 200
app2 | [APP2] GET / → 200
app3 | [APP3] GET / → 200
```

That proves the reverse proxy and load balancer are working.

---

## 41. Useful `/server` Endpoint

For learning, add:

```ts
app.get('/server', (_req, res) => {

  res.json({
    server: APP_NAME,
  });

});
```

Then:

```bash
curl http://localhost:4001/server
```

returns:

```json
{
  "server": "APP1"
}
```

while:

```bash
curl http://localhost:8080/server
```

may return:

```json
{
  "server": "APP3"
}
```

The next request may hit another backend.

This is one of the easiest ways to verify load balancing.

---

## 42. Do Backend Containers Need `ports`?

Not necessarily.

Current:

```yaml
app1:
  ports:
    - "4001:4000"
```

This exposes APP1 to the host.

But Nginx communicates using Docker's internal network:

```text
nginx → app1:4000
```

A more production-like configuration could use:

```yaml
app1:
  expose:
    - "4000"
```

instead of host port mapping.

Then:

```text
Internet / Host
       |
       v
    Nginx
       |
 Docker private network
       |
 +-----+-----+
 |     |     |
APP1  APP2  APP3
```

Only Nginx is publicly exposed.

For learning, keeping host ports is convenient because you can test each backend directly.

---

## 43. Why Nginx Should Be the Public Entry Point

Without Nginx:

```text
User needs to know:

4001
4002
4003
```

With Nginx:

```text
User only knows:

example.com
```

Nginx knows:

```text
APP1
APP2
APP3
```

The internal architecture is hidden from the client.

This is a major purpose of a reverse proxy.

---

## 44. What Happens if One Backend Dies?

Suppose:

```text
APP1 ✅
APP2 ❌
APP3 ✅
```

Test by stopping APP2:

```bash
docker compose stop app2
```

Then:

```bash
curl http://localhost:8080
```

Nginx may encounter failures for APP2 but can continue serving requests through working upstreams depending on failure handling.

Restart it:

```bash
docker compose start app2
```

This is a useful experiment for understanding resilience.

---

## 45. `depends_on`

```yaml
depends_on:
  - app1
  - app2
  - app3
```

This tells Compose to start backend services before Nginx.

But remember:

```text
started ≠ ready
```

`depends_on` alone does not guarantee that the application inside a container is already ready to receive traffic.

More advanced deployments use:

```text
health checks
readiness checks
```

---

## 46. Node Production Docker Stage

```dockerfile
FROM base AS production

RUN npm ci --omit=dev

COPY --from=build /app/dist ./dist
COPY --from=build /app/src/public ./dist/public

EXPOSE 4000

CMD ["npm", "start"]
```

Every backend service uses the same application image.

```text
APP1 = same application
APP2 = same application
APP3 = same application
```

Only environment variables differ.

That is a common horizontal-scaling pattern.

---

## 47. Express Cleanup

If `/api/contact` is defined twice, remove the duplicate.

Keep one handler:

```ts
app.post('/api/contact', (req, res) => {

  const { name, email, message } = req.body;

  if (!name || !email || !message) {

    return res.status(400).json({
      message: 'Please fill in all fields.',
    });

  }

  return res.json({
    message: `Thanks ${name}! Your message was received successfully.`,
  });
});
```

---

## 48. Useful Debugging Commands

Check containers:

```bash
docker compose ps
```

or:

```bash
docker ps
```

See Nginx logs:

```bash
docker compose logs nginx
```

Follow Nginx logs:

```bash
docker compose logs -f nginx
```

Backend logs:

```bash
docker compose logs -f app1 app2 app3
```

Everything:

```bash
docker compose logs -f nginx app1 app2 app3
```

Test Nginx:

```bash
curl http://localhost:8080
```

Test APP1 directly:

```bash
curl http://localhost:4001
```

Check Nginx configuration syntax:

```bash
docker compose exec nginx nginx -t
```

Expected:

```text
syntax is ok
test is successful
```

View running Nginx config:

```bash
docker compose exec nginx cat /etc/nginx/nginx.conf
```

Enter Nginx container:

```bash
docker compose exec nginx sh
```

Inside:

```bash
cat /etc/nginx/nginx.conf
```

Exit:

```bash
exit
```

---

## 49. Rebuild After Changes

If `nginx.conf` is copied during the Docker build, rebuild Nginx after changing it:

```bash
docker compose up -d --build nginx
```

If backend code changed:

```bash
docker compose up -d --build
```

---

## 50. Final Mental Model

```text
                         CLIENT
                           |
                           |
                     localhost:8080
                           |
                           v
                    +-------------+
                    |    Docker   |
                    |  8080 : 80  |
                    +------+------+
                           |
                           v
                    +-------------+
                    |    NGINX    |
                    |   port 80   |
                    +------+------+
                           |
                           |
                  reverse proxy
                  load balancing
                           |
             +-------------+-------------+
             |             |             |
             v             v             v
          app1:4000     app2:4000     app3:4000
             |             |             |
             v             v             v
           APP1          APP2          APP3
```

From the host:

```text
localhost:4001 → app1:4000
localhost:4002 → app2:4000
localhost:4003 → app3:4000

localhost:8080 → nginx:80
```

Internally:

```text
nginx → app1:4000
nginx → app2:4000
nginx → app3:4000
```

The distinction between **host networking** and **Docker internal networking** is one of the most important concepts in this setup.

---

## 51. Nginx in One Sentence

When someone requests:

```text
localhost:8080
```

Nginx receives the request, chooses one backend from `nodejs_cluster`, forwards the request to that backend, receives its response, and returns the response to the client.

```text
Client
   ↓
Nginx
   ↓
Choose backend
   ↓
Forward request
   ↓
Backend processes request
   ↓
Nginx
   ↓
Client
```

That is the core idea behind this **Dockerized Nginx reverse proxy + load balancer setup**.

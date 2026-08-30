# Hosting a React (Vite) App with Locally Installed Nginx

> **Purpose of this note:** Understand what Nginx is doing when it hosts
> a React production build, where the files live, how to navigate the
> Linux filesystem, what configuration is needed, and how to restore the
> default Nginx page later.

------------------------------------------------------------------------

## 1. The Big Picture

During development, Vite runs a development server:

``` bash
npm run dev
```

Typical flow:

``` text
Browser
   |
   v
Vite Dev Server
   |
   v
React source files
```

This is great for development because Vite gives us hot reload, fast
rebuilds, debugging support, etc.

But a normal React/Vite production application does **not need a
Node/Vite server just to serve the frontend files**.

We first build the application:

``` bash
npm run build
```

Vite converts the source code into production-ready **static files**:

``` text
dist/
├── index.html
└── assets/
    ├── *.js
    ├── *.css
    └── other assets
```

These are just static files.

Nginx is extremely good at serving static files.

Production-style flow:

``` text
React source code
      |
      | npm run build
      v
    dist/
      |
      | copy production files
      v
/var/www/html/
      |
      v
    Nginx
      |
      | HTTP :80
      v
    Browser
```

So after building the React app, **Vite is no longer involved in serving
it**.

------------------------------------------------------------------------

# 2. Install Nginx

On Ubuntu/Linux Mint:

``` bash
sudo apt update
sudo apt install nginx
```

Check whether Nginx is running:

``` bash
sudo systemctl status nginx
```

You can also check its version:

``` bash
nginx -v
```

Open the default site:

``` bash
xdg-open http://localhost
```

Or manually visit:

``` text
http://localhost
```

Normally you will see the Nginx welcome page.

------------------------------------------------------------------------

# 3. Important Nginx Locations

Two locations are especially important:

``` text
/etc/nginx/
/var/www/html/
```

They serve completely different purposes.

## `/etc/nginx`

This contains **Nginx configuration**.

For example:

``` text
/etc/nginx/sites-available/default
```

Think:

``` text
/etc/nginx = instructions for Nginx
```

## `/var/www/html`

This contains the **website files Nginx serves** with the default
Ubuntu/Debian configuration.

Initially it may contain:

``` text
/var/www/html/
└── index.nginx-debian.html
```

Think:

``` text
/var/www/html = actual website content
```

Therefore:

``` text
/etc/nginx                  -> configuration
/var/www/html               -> website files
```

------------------------------------------------------------------------

# 4. Linux Path Lesson: `/` vs No `/`

Suppose your terminal is currently here:

``` text
~/Root/vite-react
```

If you run:

``` bash
cat etc/nginx/sites-available/default
```

Linux interprets it as a **relative path**.

It effectively looks for:

``` text
~/Root/vite-react/etc/nginx/sites-available/default
```

That doesn't exist.

Instead use:

``` bash
cat /etc/nginx/sites-available/default
```

The leading `/` means:

> Start from the root of the Linux filesystem.

Similarly:

``` bash
ls /var/www/html
```

is correct.

But:

``` bash
ls var/www/html
```

means:

``` text
CURRENT_DIRECTORY/var/www/html
```

and will usually fail.

------------------------------------------------------------------------

# 5. Navigating to Nginx Configuration

From anywhere:

``` bash
cd /etc/nginx
```

See its contents:

``` bash
ls
```

Go to available sites:

``` bash
cd /etc/nginx/sites-available
```

Check files:

``` bash
ls
```

Usually:

``` text
default
```

Read it:

``` bash
cat default
```

Or edit it:

``` bash
sudo nano /etc/nginx/sites-available/default
```

You need `sudo` because `/etc` contains system configuration files.

------------------------------------------------------------------------

# 6. Navigating to the Website Directory

From your React folder---or literally anywhere---you can run:

``` bash
cd /var/www/html
```

Check the files:

``` bash
ls -la
```

Originally you may see:

``` text
index.nginx-debian.html
```

This is the default Nginx welcome page.

Important:

``` text
~/Root/vite-react
```

and

``` text
/var/www/html
```

are completely separate locations.

You don't need to navigate upward from React and somehow "find" `/var`.

Just use the absolute path:

``` bash
cd /var/www/html
```

------------------------------------------------------------------------

# 7. Build the Vite React Application

Go to your React project:

``` bash
cd ~/Root/vite-react
```

Build it:

``` bash
npm run build
```

Vite creates:

``` text
vite-react/
├── src/
├── public/
├── package.json
└── dist/
```

Check:

``` bash
ls dist
```

Typically:

``` text
assets
index.html
```

The `dist` directory is the important part.

Your source files are for development:

``` text
src/
```

Your production-ready frontend is:

``` text
dist/
```

------------------------------------------------------------------------

# 8. Why We Don't Put `src/` into Nginx

Don't copy:

``` text
src/
```

into `/var/www/html`.

Browsers aren't supposed to consume your development React project
directly.

Vite processes things such as:

``` text
React components
JSX/TSX
TypeScript
imports
CSS
dependencies
assets
```

and generates browser-ready files.

So:

``` text
src/
   |
   | npm run build
   v
dist/
   |
   | Nginx serves these
   v
Browser
```

------------------------------------------------------------------------

# 9. Remove the Default Nginx Page

The default page was:

``` text
/var/www/html/index.nginx-debian.html
```

Remove it:

``` bash
sudo rm /var/www/html/index.nginx-debian.html
```

This does **NOT uninstall or break Nginx**.

You're only deleting one HTML file.

Think of Nginx as a waiter and `/var/www/html` as the shelf containing
what the waiter serves.

You removed:

``` text
index.nginx-debian.html
```

from the shelf.

The waiter---Nginx---is still there.

------------------------------------------------------------------------

# 10. Copy the React Build to Nginx

From:

``` text
~/Root/vite-react
```

run:

``` bash
sudo cp -r dist/* /var/www/html/
```

Why `sudo`?

Because `/var/www/html` is a system-owned directory and your normal user
may not have permission to modify it.

Now verify:

``` bash
ls /var/www/html
```

You should see something like:

``` text
assets
index.html
```

The structure is now:

``` text
/var/www/html/
├── index.html
└── assets/
```

Nginx can serve these files.

------------------------------------------------------------------------

# 11. Configure Nginx for React

Open:

``` bash
sudo nano /etc/nginx/sites-available/default
```

A simple configuration is:

``` nginx
server {
    listen 80 default_server;
    listen [::]:80 default_server;

    root /var/www/html;

    index index.html;

    server_name _;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

Let's understand every important part.

------------------------------------------------------------------------

# 12. `listen 80`

``` nginx
listen 80 default_server;
```

Nginx listens for HTTP traffic on port 80.

Therefore:

``` text
http://localhost
```

implicitly means:

``` text
http://localhost:80
```

Flow:

``` text
Browser
   |
   | localhost:80
   v
Nginx
```

------------------------------------------------------------------------

# 13. `root /var/www/html`

``` nginx
root /var/www/html;
```

This tells Nginx:

> Look inside `/var/www/html` when someone requests website files.

For example:

``` text
GET /
```

eventually serves:

``` text
/var/www/html/index.html
```

A request for:

``` text
/assets/app.js
```

can map to:

``` text
/var/www/html/assets/app.js
```

This is why we copied our Vite `dist` contents there.

------------------------------------------------------------------------

# 14. `index index.html`

``` nginx
index index.html;
```

This tells Nginx which file should act as the directory's default page.

So:

``` text
http://localhost/
```

can serve:

``` text
/var/www/html/index.html
```

That `index.html` is now the entry point generated by Vite.

------------------------------------------------------------------------

# 15. Why React Needs `try_files`

This is the most important React-specific line:

``` nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

Suppose your React Router application has:

``` text
/
/about
/contact
/dashboard
```

When navigating inside React, React Router handles these routes in the
browser.

But imagine directly visiting:

``` text
http://localhost/dashboard
```

or refreshing that page.

Nginx receives:

``` text
GET /dashboard
```

Without special handling, Nginx may try to find:

``` text
/var/www/html/dashboard
```

There is no real `dashboard` file.

Your files might only be:

``` text
index.html
assets/
```

So Nginx would return:

``` text
404 Not Found
```

The following fixes that:

``` nginx
try_files $uri $uri/ /index.html;
```

It roughly means:

``` text
Request /dashboard
      |
      v
Does /var/www/html/dashboard exist?
      |
     NO
      |
      v
Try /index.html
      |
      v
React application loads
      |
      v
React Router sees /dashboard
      |
      v
Render Dashboard component
```

This is why SPA applications commonly need an `index.html` fallback.

------------------------------------------------------------------------

# 16. Test the Nginx Configuration

Never blindly reload after editing configuration.

First run:

``` bash
sudo nginx -t
```

You want something similar to:

``` text
syntax is ok
test is successful
```

If there's an error, fix it before reloading.

------------------------------------------------------------------------

# 17. Reload Nginx

After configuration changes:

``` bash
sudo systemctl reload nginx
```

`reload` tells Nginx to reread the configuration without unnecessarily
stopping the service.

You can then open:

``` bash
xdg-open http://localhost
```

Your React application should appear.

------------------------------------------------------------------------

# 18. What Is Actually Happening Now?

At this point you do **not** need:

``` bash
npm run dev
```

You also don't need:

``` bash
npm run serve
```

for this static frontend.

The application was already built.

The full flow is:

``` text
Developer writes React
        |
        v
src/*.tsx
        |
        | npm run build
        v
dist/
├── index.html
└── assets/
        |
        | copy
        v
/var/www/html/
├── index.html
└── assets/
        |
        | Nginx reads files
        v
      Nginx
        |
        | HTTP port 80
        v
      Browser
```

This is the key idea to remember years later:

> **React creates the frontend. Vite builds it. Nginx serves the
> resulting static files.**

------------------------------------------------------------------------

# 19. Important Difference: Development vs Production

Development:

``` text
Browser
   |
   v
Vite development server
   |
   v
React source
```

Command:

``` bash
npm run dev
```

Production-style static hosting:

``` text
React source
   |
   | npm run build
   v
dist/
   |
   v
Nginx
   |
   v
Browser
```

Nginx doesn't compile React.

Nginx doesn't understand JSX.

Nginx doesn't run React components.

Nginx simply serves files such as:

``` text
HTML
CSS
JavaScript
images
fonts
```

------------------------------------------------------------------------

# 20. Why Use Nginx Instead of Vite Dev Server?

The Vite development server is designed for development.

It provides things like:

``` text
Hot Module Replacement
development debugging
fast rebuilds
developer tooling
```

Nginx is designed to be a production-grade web server/reverse proxy.

For static frontend files it can efficiently handle:

``` text
HTTP requests
static file delivery
caching
compression
TLS/HTTPS
routing
reverse proxying
```

So their responsibilities are different.

------------------------------------------------------------------------

# 21. Understanding `~`

Another Linux lesson from this exercise.

`~` means your current user's home directory.

For example:

``` text
~
```

may represent:

``` text
/home/your-user
```

Therefore:

``` text
~/Root
```

means:

``` text
/home/your-user/Root
```

But this:

``` text
~Root
```

does **not** mean:

``` text
~/Root
```

`~username` has a different meaning in the shell: it refers to another
user's home directory if such a user exists.

Correct:

``` bash
cd ~/Root
```

Incorrect for your intended purpose:

``` bash
cd ~Root
```

------------------------------------------------------------------------

# 22. Relative vs Absolute Paths

Suppose you're here:

``` text
~/Root
```

This:

``` bash
cd vite-react
```

is a relative path.

It means:

``` text
CURRENT_DIRECTORY/vite-react
```

This:

``` bash
cd ./vite-react
```

also means the directory relative to your current location.

But:

``` bash
cd /var/www/html
```

is an absolute path.

It starts from:

``` text
/
```

The root of the Linux filesystem.

Useful mental model:

``` text
/               -> filesystem root
~               -> your home directory
.               -> current directory
..              -> parent directory
~/Root          -> Root inside your home
/var/www/html   -> absolute system path
```

------------------------------------------------------------------------

# 23. Backing Up the React Files

Suppose you want to temporarily restore the original Nginx page.

Create a backup directory:

``` bash
mkdir -p ~/Root/react-nginx-backup
```

Move your hosted React files there:

``` bash
sudo mv /var/www/html/* ~/Root/react-nginx-backup/
```

Important:

``` bash
~/Root/react-nginx-backup
```

is correct.

Don't write:

``` bash
~Root/react-nginx-backup
```

Also remember Linux filenames are exact. If you created:

``` text
react-ngnix-backup
```

then you must use that exact spelling unless you rename it.

You could rename it:

``` bash
mv ~/Root/react-ngnix-backup ~/Root/react-nginx-backup
```

------------------------------------------------------------------------

# 24. Restore the Default Nginx Welcome Page

If you deleted:

``` text
/var/www/html/index.nginx-debian.html
```

you can restore package-provided files by reinstalling the relevant
Nginx package on Debian/Ubuntu-based systems:

``` bash
sudo apt install --reinstall nginx-common
```

Then inspect:

``` bash
ls /var/www/html
```

If the default file is restored, you'll see:

``` text
index.nginx-debian.html
```

Reload if needed:

``` bash
sudo systemctl reload nginx
```

Then:

``` bash
xdg-open http://localhost
```

You should get the default Nginx welcome page again.

------------------------------------------------------------------------

# 25. Getting the React App Back Again

Remove or move the default page:

``` bash
sudo rm /var/www/html/index.nginx-debian.html
```

Then move your backup back:

``` bash
sudo mv ~/Root/react-nginx-backup/* /var/www/html/
```

Or simply rebuild your React application:

``` bash
cd ~/Root/vite-react
npm run build
sudo cp -r dist/* /var/www/html/
```

Then:

``` bash
sudo nginx -t
sudo systemctl reload nginx
```

------------------------------------------------------------------------

# 26. Commands Worth Remembering

Install:

``` bash
sudo apt update
sudo apt install nginx
```

Check Nginx:

``` bash
sudo systemctl status nginx
```

Start:

``` bash
sudo systemctl start nginx
```

Stop:

``` bash
sudo systemctl stop nginx
```

Restart:

``` bash
sudo systemctl restart nginx
```

Reload configuration:

``` bash
sudo systemctl reload nginx
```

Test configuration:

``` bash
sudo nginx -t
```

Website files:

``` bash
cd /var/www/html
```

Nginx config:

``` bash
cd /etc/nginx
```

Default site config:

``` bash
sudo nano /etc/nginx/sites-available/default
```

Build React:

``` bash
npm run build
```

Copy build:

``` bash
sudo cp -r dist/* /var/www/html/
```

Open localhost:

``` bash
xdg-open http://localhost
```

------------------------------------------------------------------------

# 27. The One Mental Model to Remember

If you forget every command years from now, remember this:

``` text
             DEVELOPMENT

React Source Code
      |
      | npm run dev
      v
 Vite Dev Server
      |
      v
   Browser


             PRODUCTION BUILD

React Source Code
      |
      | npm run build
      v
     dist/
      |
      | deployment/copy
      v
Web Server Directory
(/var/www/html in this local example)
      |
      v
    Nginx
      |
      v
   Browser
```

Nginx doesn't care whether the static files originally came from React,
Vue, Angular, plain HTML, or something else.

As far as Nginx is concerned, it is serving files.

``` text
Browser: "Give me /"
Nginx:   "Here is index.html."

Browser: "Give me /assets/app.js"
Nginx:   "Here is app.js."

Browser: "Give me /assets/app.css"
Nginx:   "Here is app.css."
```

That is the core purpose of static hosting.

------------------------------------------------------------------------

# 28. Final Summary

For this local exercise:

``` text
SOURCE
~/Root/vite-react
        |
        | npm run build
        v
~/Root/vite-react/dist
        |
        | sudo cp -r dist/* /var/www/html/
        v
HOSTED FILES
/var/www/html
        |
        | configured by
        v
/etc/nginx/sites-available/default
        |
        v
NGINX :80
        |
        v
http://localhost
```

The three locations to remember are:

``` text
~/Root/vite-react/dist
```

**What you built.**

``` text
/var/www/html
```

**What Nginx is serving.**

``` text
/etc/nginx/sites-available/default
```

**How you've told Nginx to serve it.**

And the React SPA-specific configuration to remember is:

``` nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

because real server files and client-side React routes are not the same
thing.

------------------------------------------------------------------------

## Next Concept After This Lesson

Once this makes sense, the natural next steps are:

1.  Host the React application from a dedicated directory instead of
    `/var/www/html`.
2.  Create your own Nginx site file instead of editing `default`.
3.  Learn `sites-available` vs `sites-enabled`.
4.  Host multiple websites.
5.  Learn `server_name`.
6.  Use Nginx as a reverse proxy for a Node/Express backend.
7.  Add HTTPS.
8.  Put the same architecture into Docker.
9.  Compare this local setup with AWS production deployment.

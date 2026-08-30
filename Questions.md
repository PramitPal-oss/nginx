# Nginx Complete Practice Questions

## Level 1 — Nginx Fundamentals

- [ ] **Q1.** Install Nginx on Linux and verify that it is running.
- [ ] **Q2.** Find the main Nginx configuration file.
- [ ] **Q3.** Find where the default website configuration is stored.
- [ ] **Q4.** Find the default directory from which Nginx serves HTML files.
- [ ] **Q5.** Explain the difference between:
  - `/etc/nginx/nginx.conf`
  - `/etc/nginx/conf.d/`
  - `/etc/nginx/sites-available/`
  - `/etc/nginx/sites-enabled/`
  - `/var/www/html`

- [ ] **Q6.** Test whether your Nginx configuration is valid.
- [ ] **Q7.** Reload Nginx without stopping the server.
- [ ] **Q8.** Stop, start, and restart Nginx.
- [ ] **Q9.** Find which process is listening on port `80`.
- [ ] **Q10.** Explain the difference between **reload** and **restart**.

---

# Level 2 — Serve a Static Website

Create this structure:

```text
website/
├── index.html
├── about.html
├── css/
│   └── style.css
└── images/
    └── logo.png
```

Then solve:

- [ ] **Q11.** Configure Nginx to serve this website.
- [ ] **Q12.** Set `index.html` as the default file.
- [ ] **Q13.** Explain what the `root` directive does.
- [ ] **Q14.** Explain what the `index` directive does.
- [ ] **Q15.** Configure Nginx to return `404` when a requested file doesn't exist.
- [ ] **Q16.** Access `/about.html` through Nginx.
- [ ] **Q17.** Delete `about.html` and observe what happens.
- [ ] **Q18.** Find the request inside the Nginx access log.
- [ ] **Q19.** Find the resulting error inside the error log.

---

# Level 3 — Host a React Application

Take one of your React/Vite applications.

- [ ] **Q20.** Create its production build.
- [ ] **Q21.** Identify the generated build directory.
- [ ] **Q22.** Serve the React production files using Nginx instead of `npm run dev`.
- [ ] **Q23.** Explain why Node/Vite does not need to remain running after building a purely static React application.
- [ ] **Q24.** Configure:

```nginx
try_files $uri $uri/ /index.html;
```

Explain every part.

- [ ] **Q25.** Create a React route such as:

```text
/users
```

Open it directly from the browser and make sure refreshing it does not produce a 404.

- [ ] **Q26.** Explain why React Router applications commonly require the `try_files` fallback.

---

# Level 4 — Location Blocks

Create different resources and practice matching them.

- [ ] **Q27.** Create a `/images/` location.
- [ ] **Q28.** Create an `/api/` location.
- [ ] **Q29.** Create an exact match for `/admin`.
- [ ] **Q30.** Create a regex location matching `.jpg` and `.png`.
- [ ] **Q31.** Explain the difference between:

```nginx
location /
location = /
location ^~ /images/
location ~ \.php$
location ~* \.(jpg|png)$
```

- [ ] **Q32.** Explain case-sensitive vs case-insensitive regex locations.
- [ ] **Q33.** Given several overlapping location blocks, predict which one Nginx will choose.

---

# Level 5 — Dockerized Nginx

Do not use locally installed Nginx for this section.

Create:

```text
nginx-practice/
├── docker-compose.yml
├── nginx/
│   └── nginx.conf
└── html/
    ├── index.html
    └── style.css
```

- [ ] **Q34.** Run Nginx using Docker Compose.
- [ ] **Q35.** Map:

```text
localhost:8080 → container:80
```

- [ ] **Q36.** Mount the HTML directory into:

```text
/usr/share/nginx/html
```

- [ ] **Q37.** Mount your custom Nginx configuration.
- [ ] **Q38.** Explain what `:ro` means on a volume mount.
- [ ] **Q39.** Enter the running Nginx container.
- [ ] **Q40.** Find the HTML files from inside the container.
- [ ] **Q41.** Find the Nginx configuration from inside the container.
- [ ] **Q42.** Test the Nginx configuration from inside the container.
- [ ] **Q43.** Reload Nginx from inside the container.
- [ ] **Q44.** Change only `nginx.conf`. Determine whether you need:
  - container restart
  - Nginx reload
  - Docker image rebuild

- [ ] **Q45.** Change `index.html` through a bind mount and determine whether a rebuild is required.

---

# Level 6 — Reverse Proxy

Create a Node/Express backend running on port `3000`.

Create:

```text
GET /api/hello
```

Return:

```json
{
  "message": "Hello from Node"
}
```

Then:

- [ ] **Q46.** Configure Nginx so:

```text
Browser
   ↓
Nginx :8080
   ↓
Node :3000
```

- [ ] **Q47.** Proxy `/api/` requests to Node.
- [ ] **Q48.** Explain what `proxy_pass` does.
- [ ] **Q49.** Forward these headers:

```nginx
proxy_set_header Host $host;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
```

Explain why each exists.

- [ ] **Q50.** Verify that requests actually pass through Nginx.
- [ ] **Q51.** Check both Nginx and backend logs.
- [ ] **Q52.** Stop the Node server and observe what Nginx returns.
- [ ] **Q53.** Find the corresponding error in the Nginx error log.

---

# Level 7 — Load Balancing

Create three Node containers:

```text
app1
app2
app3
```

Each should return its application name.

Example:

```json
{
  "server": "app1"
}
```

Configure:

```nginx
upstream nodejs_cluster {
    server app1:4000;
    server app2:4000;
    server app3:4000;
}
```

- [ ] **Q54.** Send repeated requests and observe which backend handles them.
- [ ] **Q55.** Explain Nginx's default load-balancing algorithm.
- [ ] **Q56.** Configure `least_conn`.
- [ ] **Q57.** Explain when `least_conn` is useful.
- [ ] **Q58.** Stop `app2`.
- [ ] **Q59.** Observe how Nginx behaves when one backend becomes unavailable.
- [ ] **Q60.** Start `app2` again and verify traffic returns to it.

---

# Level 8 — Headers and Caching

Create:

```text
/css/style.css
/js/app.js
/images/logo.png
```

- [ ] **Q61.** Configure browser caching for static resources.
- [ ] **Q62.** Add an `expires` directive.
- [ ] **Q63.** Add a `Cache-Control` header.
- [ ] **Q64.** Use browser DevTools to inspect the response headers.
- [ ] **Q65.** Explain the difference between browser cache and Nginx/server-side caching.
- [ ] **Q66.** Explain why CSS/images can normally be cached much longer than HTML.

---

# Level 9 — Gzip Compression

- [ ] **Q67.** Enable gzip globally.
- [ ] **Q68.** Configure gzip for:
  - CSS
  - JavaScript
  - JSON
  - XML
  - SVG

- [ ] **Q69.** Configure a minimum response size before compression occurs.
- [ ] **Q70.** Explain `gzip_min_length`.
- [ ] **Q71.** Explain `gzip_types`.
- [ ] **Q72.** Explain why compressing an already-compressed image such as JPEG usually provides little benefit.
- [ ] **Q73.** Use `curl` to request compressed content.
- [ ] **Q74.** Verify the response contains:

```text
Content-Encoding: gzip
```

- [ ] **Q75.** Disable gzip and compare the transferred response size.

---

# Level 10 — HTTPS / SSL

Generate a self-signed certificate.

- [ ] **Q76.** Create an SSL directory inside the Nginx environment.
- [ ] **Q77.** Generate:
  - private key
  - self-signed certificate

- [ ] **Q78.** Explain what the `.key` file contains.
- [ ] **Q79.** Explain what the `.crt` file contains.
- [ ] **Q80.** Configure Nginx to listen using SSL.
- [ ] **Q81.** Configure `ssl_certificate`.
- [ ] **Q82.** Configure `ssl_certificate_key`.
- [ ] **Q83.** Access the website over HTTPS.
- [ ] **Q84.** Explain why the browser warns about your self-signed certificate.
- [ ] **Q85.** Redirect HTTP traffic to HTTPS.

---

# Level 11 — HTTP/2

- [ ] **Q86.** Enable HTTP/2 on your HTTPS server.
- [ ] **Q87.** Explain why HTTP/2 is normally used together with HTTPS in browsers.
- [ ] **Q88.** Verify that the browser is communicating using HTTP/2.
- [ ] **Q89.** Compare HTTP/1.1 and HTTP/2 conceptually.
- [ ] **Q90.** Explain HTTP/2 multiplexing.
- [ ] **Q91.** Explain why HTTP/2 reduces the need for many parallel TCP connections.
- [ ] **Q92.** Explain HTTP/2 header compression.
- [ ] **Q93.** Explain HTTP/2 binary framing.
- [ ] **Q94.** Explain HTTP/2 streams.

---

# Level 12 — HTTP/2 Server Push

Answer these conceptually because modern browser support for HTTP/2 Server Push has largely disappeared.

- [ ] **Q95.** What was HTTP/2 Server Push designed to solve?
- [ ] **Q96.** Explain this flow:

```text
Browser → GET /index.html

Server → index.html
Server → style.css
Server → app.js
```

- [ ] **Q97.** Why could pushing CSS before the browser discovers it reduce latency?
- [ ] **Q98.** What problem occurs if the browser already has the pushed resource cached?
- [ ] **Q99.** Why did HTTP/2 Server Push become unpopular?
- [ ] **Q100.** What modern techniques can replace many Server Push use cases?

---

# Level 13 — Debugging Challenges

Do not immediately search the internet for these.

## Challenge 1

Nginx shows:

```text
403 Forbidden
```

- [ ] Find the cause and fix it.

## Challenge 2

Nginx shows:

```text
404 Not Found
```

but the file exists.

- [ ] Investigate `root`, URI mapping, permissions, and location matching.

## Challenge 3

Nginx shows:

```text
502 Bad Gateway
```

- [ ] Determine whether the backend is running.
- [ ] Check the upstream hostname and port.
- [ ] Check Docker networking.
- [ ] Check Nginx error logs.

## Challenge 4

Your CSS file exists but the page has no styling.

- [ ] Inspect browser Network.
- [ ] Check HTTP status.
- [ ] Check requested URL.
- [ ] Check Nginx `root`.
- [ ] Check MIME/content type.
- [ ] Inspect the file inside the container.

## Challenge 5

You modify `nginx.conf`, but nothing changes.

Determine whether you forgot to:

```text
test config
        ↓
reload Nginx
```

## Challenge 6

You run:

```bash
openssl ...
```

inside the Nginx container and receive:

```text
openssl: not found
```

- [ ] Explain why this happens.
- [ ] Determine which Linux distribution the container uses.
- [ ] Find an appropriate way to generate/provide the certificate without blindly modifying a production container.

---

# Final Project — Build Everything Together

This is the most important exercise.

Build this architecture completely from scratch:

```text
                         ┌── app1
Browser                  │
   │                     ├── app2
   ▼                     │
HTTPS                    └── app3
   │                         ▲
   ▼                         │
┌───────────────┐             │
│     Nginx     │─────────────┘
│               │
│ Static React  │
│ Reverse Proxy │
│ Load Balancer │
│ Gzip          │
│ Cache         │
│ HTTPS         │
│ HTTP/2        │
└───────────────┘
```

Requirements:

- [ ] **Q101.** Everything must run with Docker Compose.
- [ ] **Q102.** Nginx must serve a React production build.
- [ ] **Q103.** React routing must work after browser refresh.
- [ ] **Q104.** `/api/*` must be reverse proxied.
- [ ] **Q105.** Run three backend containers.
- [ ] **Q106.** Load balance API traffic across them.
- [ ] **Q107.** Use `least_conn`.
- [ ] **Q108.** Forward proxy headers correctly.
- [ ] **Q109.** Enable gzip.
- [ ] **Q110.** Cache appropriate static assets.
- [ ] **Q111.** Configure HTTPS using a self-signed certificate.
- [ ] **Q112.** Redirect HTTP → HTTPS.
- [ ] **Q113.** Enable HTTP/2.
- [ ] **Q114.** Make Nginx logs accessible.
- [ ] **Q115.** Verify everything using both browser DevTools and `curl`.

---

# Final Oral Questions

You should be able to answer these without commands or notes.

- [ ] What exactly is Nginx?
- [ ] What is the difference between a web server and reverse proxy?
- [ ] What is a forward proxy vs reverse proxy?
- [ ] Why put Nginx in front of Node.js?
- [ ] What does `server` mean in Nginx?
- [ ] What does `location` mean?
- [ ] What does `root` mean?
- [ ] What does `index` mean?
- [ ] What does `try_files` mean?
- [ ] What does `proxy_pass` mean?
- [ ] What is an `upstream`?
- [ ] What does `least_conn` do?
- [ ] Why forward `X-Real-IP`?
- [ ] Why forward `X-Forwarded-For`?
- [ ] What is gzip?
- [ ] What is browser caching?
- [ ] What is TLS/SSL?
- [ ] What is the difference between a private key and certificate?
- [ ] Why does HTTPS matter for HTTP/2?
- [ ] What problem does HTTP/2 multiplexing solve?
- [ ] Why is HTTP/2 Server Push generally no longer recommended?
- [ ] What causes `403`?
- [ ] What causes `404`?
- [ ] What commonly causes `502 Bad Gateway`?
- [ ] When should you reload Nginx?
- [ ] When do you need to rebuild a Docker image?
- [ ] What is the difference between changing a bind-mounted config and changing something baked into an image?
- [ ] How do you prove that Nginx is actually load balancing?
- [ ] How do you prove gzip is actually working?
- [ ] How do you prove HTTP/2 is actually being used?

---

# Target

If you can complete **Q1–Q115 + the Final Oral Questions without copying configs from your notes**, you have a strong practical foundation in the Nginx topics covered so far.

The most important section is **Q101–Q115**. It forces you to combine static serving, React SPA routing, Docker, reverse proxying, load balancing, caching, gzip, HTTPS, HTTP/2, logging, and debugging into one system.

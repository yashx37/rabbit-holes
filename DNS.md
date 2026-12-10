Background - when u do something in ur phone, u're using client-server architecture. Two things - Client and Server. 
Let's get to know them.

**Client** - something that requests a service or a resource.
**Server** - something that receives the client's request does something with it and gives a response to the client.
Eg. You [client] go to your mom [server] and ask give me something to eat.

> Formally - **Client** requests a service or resource (eg. a browser like chrome, brave etc.) and **Server** receives the request, processes it, and sends back a response OR think it as a computer or software running on a computer that provides services to other computers over the network

**You must have heard this question somewhere or you might have thought about it - `What happens when you type google[.]com in your browser and hit enter.` Many things happen let's just list them in a high level understanding.**

1. Browser cache lookup
2. DNS lookup and domain resolution (we'll go through DNS rabbit-holes here)
3. Browser establishes a TCP connection
4. TLS handshake establishes a secure connection.
5. Browser sends an HTTP request
6. The server processes the request
7. Server sends the response
8. Browser receives the HTML
9. Browser fetches additional resources (CSS, Javascript, images)
10. Browser parses and renders the webpage

So what is a domain name ? the thing that you typed in your browser - `google.com` is the domain name - a human readable address. Using this address you can reach the google servers and ask something you want from it. And for communicating to the server you need to establish a network connection with it. And the text `google.com` doesn't work for this - your computer needs IP Adress of the server (or other computer) in order to locate and communicate with them. (`google.com` is just readable and easy to remember for humans - imagine remembering something like `142.250.x.y` and hundreds of different of these for different websites!)

Here comes DNS that translates `google.com` to something like `142.250.183.14` to help your computer reach the google servers.

Ok so maybe it stores a pair like `google.com` -> `142.250.183.14` and when you ask it for `google.com` it searches and gives you `142.250.183.14` back ?

Exactly. this is the basic idea. Also note that there can be multiple IP Addresses for a domain and it may change over time. So we can't say that DNS is a simple one-to-one mapping. Also DNS doesn't have one central place storing all these mappings instead the information is distributed across different DNS servers. Different servers are responsible for different domains (One can ask the other to help them find an answer).

So, does the DNS store a pair like <domain_name, list_of_ip_addresses> ?

No. It stores the information in a standardized structure called a `DNS Resource Record - RR`. It contains several fields: NAME, TYPE, CLASS, TTL, RDLENGTH, RDATA (we'll see each later). If a domain has multiple IP addresses, it has multiple resource records with the same name and type.

But where are these records physically stored ?

These are stored on DNS servers operated by the DNS hosting providers or domain owners like a company might use providers like AWS Route 53, Cloudflare DNS, Google Cloud DNS. One thing, someone you buy a domain from(the **domain registrar**) and where you manage its DNS records (the **DNS hosting provider**) may be different or same companies like buy a domain from GoDaddy and host your records with Google Cloud DNS or Azure DNS or many registrars provide hosting too.

What if I buy a domain from one registrar (say GoDaddy) and want to host it using another provider (say Cloudflare) ?

So, when you get a domain from say GoDaddy & choose say Cloudflare to host your DNS records, they give you `nameservers` that look something like `jack.ns.cloudflare.com`. A nameserver is a DNS server that holds or provides DNS information for a domain. You have to configure the nameservers with you registrar

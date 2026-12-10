Whenever you do something in your phone that involves internet, you're most likely using client-server architecture. Two components - Client and Server. 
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

So, when you get a domain from say GoDaddy & choose say Cloudflare to host your DNS records, they give you `nameservers` that look something like `jack.ns.cloudflare.com`. A nameserver helps you lookup DNS records belonging to that domain or identify which DNS server can provide you the info about it. And you have to configure your provider's nameserver with your registrar.
So the flow is like: you type `xyz.com` -> DNS resolution -> find the nameserver responsible for `xyz.com` -> ask that nameserver for the IP address of `xyz.com` -> get the IP address -> connect to the server

And what if I want to change my hosting provider later ?

create your account with provider, add your domain, recreate/import your existing DNS records, the new provider assigns you its nameservers, go to your registrar and replace it's nameservers with the new ones, wait for the delegation changes to propagate through DNS records - SIMPLE!

Now. What does GoDaddy or a registrar actually do ? Who actually owns the domain I bought ?

It registers domain names on your behalf and provides you extra features like domain renewal, domain transfer, nameserver management, domain locking etc. When you buy a domain, you're generally obtaining a time-limited registration right not the permanent ownership. The registrars manage that authoritative registration through relevant domain registry. For example, `.com` operated by Verisign, `.org` by Public Interest Registry, `. in` by NIXI's .IN registry

So how does my computer discovers the nameserver responsible for `xyz.com` ?

Here comes the DNS resolver (think of it as an intermediary that helps your computer find DNS answers). DNS has a hierarchy of servers : Root DNS servers, TLD DNS servers, Authoritative nameservers. So your DNS resolver contacts a root server, finds TLD servers, authoritative nameservers of your domain and queries that nameserver.

Where does this resolver actually exist ?

Generally, your computer is configured to use a recursive DNS resolver operated by someone else like Google, Cloudflare, Quad9 (these have their own IPs like `8.8.8.8` or `1.1.1.1`). Your ISP may also operate its own DNS resolvers. Two terms to note here: Stub resolver (the component on your computer that sends DNS queries to a configured resolver), Recursive resolver (the one that performs actual resolution proces by querying other DNS servers).

But who provides my computer the recursive resolver's IP ?

Your compuer gets teh DNS resolver's IP address through DHCP (Dynamic Host Configuration Protocol) when it joins a network. So when you connect to you home Wi-Fi, your router (may act as DNS forwarder) provides your computer with network configuration including your computer's IP address, subnet mask, default gateway, DNS resolver address.

So the flow is : your pc (DNS configuration) -> wifi router (DNS forwarding) -> upstream recursive resolver -> The DNS hierarchy

You can check your DNS configuration using below:

for windows
```
ipconfig /all
```

for linux

```
resolvectl status [OR] cat /etc/resolv.conf
```

for mac
```
scutil --dns
```


Now. Let's see the DNS hierarchy in detail.

**Root DNS Server** sits at the top and it knows where to find the DNS servers responsible for different Top-level domains (TLDs) like `.com`, `.org`, `.net`, `.in` etc. It has a list of TLD nameservers and their IP addresses. So it kinda points your resolver to the next level of the DNS hierarchy instead of handing it the exact IP address of `xyz.com`. This is called **DNS delegation**.

so there's a nameserver for TLD server too in addtion for `xyz.com` ?

YES. There are nameservers at each level of the DNS hierarchy. root nameservers know the nameservers for TLDs, the TLD nameservers know the authoritative nameservers for domains like `xyz.com`, and the `xyz.com` authoritative nameservers hold the actual DNS records for your domain.

Cool. Now, the root server points the resolver to TLD server. but how ?

here comes **DNS referral** - the root server sends a referral containing the TLD domain and its nameserver to your resolver additionally containing the IP of the nameserver for your resolver to know where exactly to go next.

The authoritative nameserver for a domain can be outside (Out-of-bailiwick) or inside (In-bailiwick) the domain. When it's inside the domain there's a circular dependency here. And `Glue Records` are used to solve this. I want you to read about it yourself.

After the referral from the root server, the **TLD nameserver** gives your resolver a referral to the **authoritative nameserver** and then the resolver contacts that authoritative nameserver to request the IP address of `xyz.com`.

So the overall flow is like

```
Resolver
   |
   | Query: xyz.com
   v
Root server
   |
   | Referral: .com nameservers
   v
.com TLD server
   |
   | Referral: xyz.com nameservers
   v
xyz.com authoritative server
   |
   | Answer: IP address
   v
Resolver
```

Note that the root and TLD servers guide your resolver and the authoritative server provides the actual DNS answers.

Now once the resolver reaches `xyz.com`'s authoritative nameserver, it asks for `xyz.com`'s IP address. The authoritative nameserver looks up its DNS records and returns a record containing something like:

```
xyz.com    300    IN    A    93.184.216.34
```

what are these fields ?

`xyz.com` is the domain name (`NAME`), `300` is the `TTL` (how long the  record can be cached - in sec), `IN` (`CLASS` - Internet), `A` is `TYPE` (means the record contains IPv4 address), `93.184.216.34` is `RDATA` (the actual IP address).

there are other `TYPE` too: `AAA` (IPv6 address), `MX` (mail server), `NS` (nameserver), `CNAME` (alias to other domain name).
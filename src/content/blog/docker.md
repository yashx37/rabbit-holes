---
title: 'Docker: From `docker run` to the Kernel'
description: 'A from-scratch rabbit hole into Docker architecture, images, containers, Dockerfiles, networking, storage, Compose, and the kernel primitives underneath.'
pubDate: '2026-12-17'
---

This article is being built in public — more sections will be added as I go deeper.

## Background
Imagine you're building an application in your favourite language/framework (Node.js/ FastAPI/  Spring Boot etc.) and say your application needs a certain environment around it to run - technically speaking, it depends on a version x of some/many other things (dependencies). It works perfectly on your laptop since you already have these dependencies installed and configured. Now you want your friend to access your application too. And for this, you must have a way to give him everything required to run your application. So maybe you could create a zip folder of your application and give it to your friend to run it on his own laptop. But say, he doesn't have all those dependencies installed on his machine. (Mind that I earlier mentioned `a version x` of dependencies - so even though the dependencies exist on a machine, those must be exactly of the same version required by the application - we call this `version consistency`). So, in order to run this, he would have to install and configure all the required dependencies (in right version) beforehand. This is quite tedious and costs lot of time.

Could we do better than manually installing and configuring these dependencies ?

Yes, we could automate the dependency installation and configuration process. For this, there existed tools like `Ansible`, `Puppet`, `Chef`. So you'd define what your machine should have to run the app and these tools would configure them automatically.

`Ansible` used `YAML` playbooks that typically connects to machines over `SSH` and executes tasks remotely whereas `Chef` used Ruby-based recipes and cookbooks to describe the configs and its clients applied those.

What was the issue with these tools then ?

Though these tools solved the problem of automating machine configuration, there were problems still. Say your friend wants to run multiple application on his machine where one application requires say version x of Python and the other requires version y. Now since these tools did machine level configuration, installing different versions for different applications on the machine could affect other running application and managing these conflicting dependencies is difficult. 

So, why not have a separate `environment` specific to your application with all the requirements limited to that environment ?

Ofcourse it could be the case. In fact we could create separate, isolated environment for each application on your friend's machine.

But what would these separate environment contain and how should it be isolated from the host and other applications ?

It should contain code, runtime, libraries and packages and other configurations. So, this is where **virtual machines** enter the picture. A VM creates kinda an entire virtual computer on your physical computer and has its own OS, Kernel, Filesystem, Runtime and dependencies, Application.

Cool. So we have a VM for each application on our computer. But who manages these VMs ?

A software layer called **hypervisor** manages them and allocates physical resources (CPU, RAM, storage) to them. You might have heard of **VMware** - that's a hypervisor. Others like VirtualBox and Hyper-V also exist.

The VMs addressed the environment consistency problem by packaging the entire application environment inside a virtual machine. This is how it worked:

create a VM using a hypervisor -> install an OS inside it -> install the required runtimes, libraries etc. -> deploy your application inside the VM -> configure everything so the application runs correctly -> package te VM as a VM image -> distribute that image to your friend -> your friend could run it using a compatible hypervisor without manually installing all those dependencies.

Cool. Best approach ?

No. Each VM included an entire guest OS including its own kernel. This consumed additional disk space and memory even though the application itself was smaller.

What better could we do then ?

Here comes the **Containers** into the picture. The core idea is sharing the host OS's kernel by multiple isolated applications instead of a separate OS for each. So, each container can have it's own application code, runtime, libraries, filesystem view, configuration etc. but they **share the host OS kernel**.

So the containers are just a lightweight VM ?

No - both are fundamentally different in acheiving isolation. VMs tend to virtualize the hardware resources each running its own guest OS & kernel and managed by a hypervisor. Whereas the containers isolate the processes at OS level, share the host OS kernel and use kernel features such as namespaces and cgroups (we'll look at these later) for isolation and resource management.

What a container actually is and what should I think of it, who manages the containers?

A container isn't a separate machine rather it's a group of processes running on the host with isolation and resource control applied to them. It's a collection of OS-level resources and processes managed and these are maintained by the **container runtime**.

So a container has kinda an isolation boundary for processes and those OS-level resources. Don't these get mixed up ? Who enforces this boundary ?

The **container runtime** configures these boundaries and the **host kernel** enforces them. The runtime uses `namespaces` and `cgroups` to configure these boundaries.

But how actually is this boundary configured ?

The runtime (say `runc`) makes system calls to the Linux kernel and the Kernel implements and enforce these. For process isolation, it uses the `clone()` system call with the `CLONE_NEWPID` flag to create a new PID namespace. For network isolation, it can use `CLONE_NEWNET` to create a new network namespace. Similary it configures other `namespaces` and `cgroups`.

what actually are namespaces and cgroups ?

These are **Linux kernel features** that make containerization possible. **Namespaces** provide **isolation** - they control what a process can see and access. Eg: A PID namespace gives a container its own process view and processes inside one PID namespace can't automatically see processes belonging to another. **Cgroups** (Control Groups) **manage the resource** usage - they control how much of the host's resouces a group of processes can consume.

How does a namespace work then ?

There can be different types of namespaces.Consider a PID namespace - normally Linux maintains a process hierarchy and every process has a PID. A PID namespace gives a group of processes its own isolated view of that process hierarchy. So when we create a new PID namespace, a process inside it can see itself as PID 1, even though the host sees the same process as PID 100 (both PIDs refer to the same process but from different namespace perspectives). The host can see processes inside the PID namespace, but processes inside that namespace don't automatically see the host's entire process list.

> A process can have different PIDs in multiple nested PID namespaces. The host sees its PID from the host namespace, while the process sees its PID from its own namespace.

There exists something called **Cgroup namespaces** too that **isolates** a process's view of the **cgroup hierarchy**. So a process inside a container can see its own cgroup as the root of its hierarchy rather than seeing the host's entire cgroup hierarchy. Note that - **Cgroups manage resource allocation and Cgroup namespaces isolate how that hierarchy appears to the processes.**

There are other namespaces too - 

- **Mount namespaces -** gives a group of processes its own view of filesystem mount points.
- **Network namespaces -** gives a group of processes its own network environment
- **UTS namespaces -** isolates the system identifiers, primarily the hostname and NIS domain name.
- **User namespaces -** allows processes to have different user nad group ID mappings inside and outside the namespace
- **IPC namespaces -** isolate certain IPC resources, such as System V IPC objects and POSIX message queues.

What about Cgroups ?

Linux organizes processes into cgroups and their resource usage is accounted for against that cgroup's limit. A cgroup in return can also have child groups.

How is a Cgroup created ?

Linux exposes cgroups through a virtual filesystem, usually mounted at `/sys/fs/cgroup`. With cgroup v2, you can create a cgroup by creating a directory:

```
sudo mkdir /sys/fs/cgroup/my-container
```

Now, to set a memory limit - say 512 MB:

```
echo 536870912 | sudo tee /sys/fs/cgroup/my-container/memory.max
```

> here, **memory.max** is a cgroup v2 **control file** and `536870912` sets the maximum memory limit to 512 MiB

Now, to place a process inside this cgroup:

```
echo 1234 | sudo tee /sys/fs/cgroup/my-container/cgroup.procs
```

> here, `1234` is the process ID

Cool. How do namespaces, cgroups etc. create an actual container ?

A container runtime (**runc**) performs these sequence of operations to create a container:

prepare the container's filesystem (**rootfs**) **->** create required namespaces to isolate the container's processes & OS-level resources **->** configure cgroups **->** setup & start the application process (the application process becomes the container's **main process - PID 1 inside its PID namespace**).

COOL!! Now that you know what containers are, why they exist and how they provide isolation etc. So would we manually need to do these Linux kernel mechanisms to create a container of your app and send it to your friend ?

NO. Here's where **Docker** comes into the picture.

# Docker

Docker is a **platform** that provides tools to build, distribute and run containers without requiring us to manually do all that Linux stuff. Docker kinda **orchestrates** those works (internally using **containerd/runc**). Note that - **Docker itself isn't a container.**

So what does Docker actually consist of ?

Docker consists of several components that work together. On a high level, the main components are **Docker Client**, **Docker Daemon** (dockerd), **Docker Engine**, **Docker Registry**, **containerd** and **runc**.

What are these and how do they work ?

1. **Docker Client**

It's the main interface through which we communicate/interact with Docker. Some of the clients are the **Docker CLI**, **Docker Desktop** (GUI), **Docker Engine API** (a REST API).

Most common is the **Docker CLI** helps us interact with Docker **via terminal**. 

2. **Docker Daemon (dockerd)**

It's a background process responsible for managing Docker resources. It runs in the background independently of the CLI.

3. **Docker Engine**

It's the core containerization technology that provides the functionality to buid and run containers. It **includes dockerd**, **APIs** and **other components** required to manage Docker resources.

4. **Docker Registry**

It's a service that stores and distributes some kinda packages/artifacts for your application (**images**) so they can be shared and retreived by the others.

But what are **images** ?

It's like a **template or a blueprint** that contains everything needed to create and run a container.

So what does an image contain then ?

It typically contains application code, runtime, libraries, dependencies, and filesystem structure required by the application. It is stored as files (and metadata) on the disk.

> So an image is a blueprint of a container whereas a container itself is a running instance/execution environment. **We use the images to create the containers.**

5. **containerd**

It's a container **runtime** responsible for **managing** the container **lifecycle** (creating, starting, stopping).

6. **runc**

It's a **low-level container runtime** that actually **creates and runs containers.** It implements **OCI** (Open Container Initiative) Runtime Specification and uses Linux kernel mechanisms to create and run containers.

> **containerd manages the container lifecycle and runc handles the low-level creation and execution of containers**


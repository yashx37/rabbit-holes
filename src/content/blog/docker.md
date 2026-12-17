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

These are **Linux kernel features** that make containerization possible. Namespaces provide isolation - they control what a process can see and access. Eg: A PID namespace gives a container its own process view and processes inside one PID namespace can't automatically see processes belonging to another. Cgroups (Control Groups) manage the resource usage - they control how much of the host's resouces a group of processes can consume.


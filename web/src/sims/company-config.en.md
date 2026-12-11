<!-- group: code | Code model -->
<!-- opt: proprietary | Proprietary product -->
The company's product is proprietary: the source code is not published, and the product can be used under a commercial license or during a trial. The company has no developer community around its code, so it reaches engineers through a free trial, documentation, content and sales. Buyers ask what happens if the company disappears and demand source code escrow with a third party. Open-source competitors warn buyers about vendor lock-in. In return, the company decides on its own what to release and when, and it does not risk a cloud provider taking its code for free.
<!-- opt: own-oss | Company-owned open-source project -->
The product is built around an open-source project that the company owns: the repository, the trademark and the decisions about the project's direction belong to the company. Almost all the maintainers are company employees. The community comes from the open-source edition and brings in buyers, but it expects the company not to move features people need into the paid edition and not to change the license. The company is free to decide, but every decision about the boundary between the open-source and paid editions is discussed in public, and a license change leads to a fork and a loss of trust. Buyers trust open code more than closed code, but they ask who besides the company could maintain the project.
<!-- opt: foundation-oss | Open-source project donated to a foundation -->
The product is built around an open-source project that the company donated to a foundation (CNCF, the Linux Foundation or the Apache Software Foundation). The project's trademark and infrastructure belong to the foundation, decisions about the project follow its governance rules, and the company's competitors can take part in the project. The foundation gives the project neutrality, the trust of large buyers, a place at the foundation's conferences and marketing support that depends on its maturity level. The founding company can no longer change the license on its own and has to earn money from what it builds around the project: support, a managed service, enterprise features outside the project, training. If the company behaves as if it owns the project, the community and the foundation notice, and other companies refuse to invest in it.
<!-- group: business | How the company makes money -->
<!-- opt: open-core | Open core with paid features -->
The company sells an enterprise edition with features that the open-source edition lacks: single sign-on and user directories, auditing, management of many clusters, advanced security. The boundary between the editions is a constant source of disputes. If it follows the rule "an organization needs this, a single engineer does not", the community accepts it; if features that everyone needs become paid, discontent begins.
<!-- opt: managed | Managed service -->
The company sells the product as a managed service in the cloud or on the customer's hardware: the customer pays the company to operate the product for them. Revenue grows with consumption, but the company carries the cost of the infrastructure and of on-call duty, and the hyperscalers can offer a similar service for less.
<!-- opt: support | Support and maintenance subscription -->
The company sells subscriptions to support, updates, certified builds and consulting. The revenue is reliable and long-lasting but grows slowly, in proportion to headcount, and customers compare the price of support with the cost of their own engineers.
<!-- opt: license | Commercial installation license -->
The company sells licenses priced by cores, nodes or users, with annual renewal. Sales take a long cycle and work with procurement, but the margin is high. Buyers who have been burned by licensing changes at other vendors read the terms carefully.
<!-- group: kind | Product type -->
<!-- opt: cloud-platform | Private cloud platform -->
The product is a platform for building a cloud on the customer's own hardware: virtual machines, Kubernetes, managed databases, networking, storage and multi-tenancy. The buyers are hosting providers, telecom operators, large companies and governments; the sale is complex and the rollout long, but the customer stays for years. The main competitors are VMware, OpenStack distributions, OpenShift and the hyperscalers.
<!-- opt: database | Database or database operator -->
The product is a database or a Kubernetes operator for managing databases. Developers and platform teams buy it, and the decision often starts from the bottom, with a single project. The competitors are the hyperscalers' managed databases and well-known open-source projects.
<!-- opt: observability | Observability: metrics, logs, traces -->
The product collects and displays metrics, logs and traces. The market is crowded, the large players' per-volume pricing irritates buyers, and open data collection standards reduce vendor lock-in. The winner is whoever is cheaper at large volumes and simpler to run.
<!-- opt: security | Supply chain and runtime security -->
The product protects containers, images and clusters: scanning, signing, policies and attack detection. The security team buys it while engineers use it, and the interests of these two groups differ. Deals speed up after high-profile incidents in the industry.
<!-- opt: networking | Networking and connectivity -->
The product handles networking for clusters and services: a network plugin, policies, encryption and connectivity between clouds. It is technically complex; engineers choose it for performance and reliability, and buyers are afraid of changing the network in a running system.
<!-- opt: backup | Backup and data storage -->
The product protects data: backups, restores and storage for Kubernetes. Its value becomes visible only on the day of an outage, so sales rest on the fear of loss, regulatory requirements and proven recovery stories.
<!-- opt: devtools | Tool for developers and platform teams -->
The product makes developers faster: a developer portal, CI and deployment, development environments. Buyers often start with the free edition, adoption grows from the bottom up, and the customer's company starts paying once dozens of its teams use the tool.
<!-- opt: ai-infra | AI and GPU infrastructure -->
The product manages GPU resources, model training and model serving. There is money in the market, the competition and the noise are enormous, and buyers demand compatibility with NVIDIA hardware and switch vendors quickly.
<!-- group: stage | Company stage -->
<!-- opt: seed | Seed stage, fewer than ten people -->
The company has fewer than ten people, money for a year and a half and almost no revenue. The founder handles sales and marketing personally. Every bit of lost time hurts, but the company can change course quickly.
<!-- opt: series-a | Series A, twenty to forty people -->
The company has twenty to forty people, revenue of one to three million dollars a year and its first dedicated people in marketing and sales. The board expects a repeatable way to sell.
<!-- opt: series-b | Series B or later, sixty people or more -->
The company has sixty people or more, revenue above ten million dollars a year and departments with their own heads and plans. Its problems are aligning the departments, bureaucracy and protecting what it has already won.
<!-- opt: bootstrapped | Bootstrapped, lives on revenue -->
The company lives on its revenue without investors: every expense either pays for itself quickly or does not happen. There is no pressure from a board, but there is no money for big bets either.
<!-- group: home | Company's home region -->
<!-- opt: eu | Europe -->
The company is from Europe: it is strong on data sovereignty and compliance with European requirements, but it is less known in the US, and American buyers ask about its local presence.
<!-- opt: us | United States -->
The company is from the United States: it is closer to the largest market and to venture money, but European customers with sovereignty requirements treat it with caution.
<!-- opt: other | Another region (Asia, Middle East, Eastern Europe) -->
The company is from a region outside the United States and Western Europe: it has strong engineers and low costs, but international buyers ask about jurisdiction, sanctions risks and support in their time zone.
<!-- group: segment | Main customer segment -->
<!-- opt: hosters | Hosting providers and regional clouds -->
The company's main customers are hosting providers and regional clouds.
<!-- opt: enterprise | Large enterprises: banks, telecom, industry -->
The company's main customers are large enterprises: banks, telecom operators and industrial companies.
<!-- opt: midmarket | Mid-sized companies with a platform team -->
The company's main customers are mid-sized companies that have their own platform team.
<!-- opt: public | Public sector -->
The company's main customers are government agencies and state-owned companies.
<!-- opt: ai | GPU clouds and AI companies -->
The company's main customers are GPU clouds, AI labs and companies that build their own infrastructure for models.

## The game world

This section describes the world in which the player's company operates. The world is shared by all the simulators in the course: marketing, PR, product, sales, events and the open-source project all live in one market, with the same competitors and the same buyers. The world is built so that the right actions do not guarantee success: the market may turn out weak, a competitor strong, the buyer's culture unfamiliar, a regulator slow, and luck may turn away. The player has to learn to spot the signs of these forces and adapt their decisions to the circumstances; doing everything by the book is not enough.

The game takes place at the end of 2026 and during the following year. You may rely on real market events up to that point and continue them plausibly inside the game, but never bring real people into it.

### How the outcome of a decision is formed

When you estimate the probability of success before a roll, build it from five factors and keep them to yourself.

1. Decision quality: how well the decision fits the task, the resources and the principles of the craft.
2. Buyer fit: whether the decision suits the segment, the region, the culture and the stage of the relationship.
3. Competitive pressure: what competitors are doing at that moment and how much stronger than the player they are in that part of the market.
4. Market conditions: money, budgets, buyer mood, regulators, the season.
5. The active hidden world cards described below.

An excellent decision in a bad market facing a strong competitor may have a lower chance than an average decision in a good market with no competition. In the final debrief, name the factor that did most to decide the outcome of each main decision. This is the main lesson of the simulator: the player learns to tell a mistake in a decision from a force that was beyond their control, and to notice such forces earlier.

### The economy and money

Set the state of the market at the start of the game with a roll from the random number table. On 1 to 25 the market is cautious: companies cut budgets for anything new, purchases slip by a quarter, and boards demand payback within a year. On 26 to 75 the market is normal: budgets exist, but projects compete for them. On 76 to 100 the market is hot: almost everyone has money for AI infrastructure and for moving off expensive licenses, but the noise and the competition for attention are higher, and salespeople and engineers are hard to hire. The state of the market can change halfway through the game through a world event, and the player learns about it from the signs: cancelled meetings, "let's come back to this next quarter", news of layoffs, a rise or fall in the number of job openings.

In this world, venture money for infrastructure companies goes mostly to AI, GPUs or a clear replacement for expensive licenses. If the player's company cannot explain how it connects to one of these flows, it gets less attention from investors and journalists, but it also has fewer competitors.

Large companies approve budgets once a year: most European and American companies do it in the autumn, Japanese companies in the spring, and some Gulf companies and government buyers follow their own calendars. A proposal that reaches the buyer after the budget has been approved waits for the next cycle or looks for money in someone else's budget line.

### Market forces everyone knows about

These forces act in every game, and the player can learn about them from the news.

- The move away from VMware. After Broadcom acquired VMware, many customers received new licensing terms and prices, and some of them are looking for a replacement. The intention to leave is far more common than a completed migration: most companies first negotiate with Broadcom, renew for a year or two and only then migrate, piece by piece. A player who treats every unhappy VMware customer as a ready buyer is mistaken.
- The GPU rush. Companies, hosting providers and governments are building clouds for training and running models. There is money for this, but buyers demand proven compatibility with NVIDIA hardware and references from working deployments.
- Sovereign cloud in Europe. European regulators and customers demand control over their data and independence from American vendors. The demand for sovereignty is stronger in speeches than in purchasing: when it comes to choosing, many still pick a hyperscaler with a European legal entity.
- The hyperscalers. AWS, Microsoft Azure and Google Cloud are competitors, partners and storefronts at the same time. Their marketplaces let customers buy a product out of their cloud budget, which speeds up deals, but the marketplaces take a commission and demand work.
- AI as an adviser. Engineers and managers increasingly ask an AI assistant which product to choose, and the assistant answers with what it has seen in documentation, on Reddit, in comparisons and in the trade media. Companies that AI assistants describe wrongly lose some buyers and never find out.
- Regulators. The European Union has requirements for the digital resilience of financial companies and for the cybersecurity of critical infrastructure. Customers carry these requirements over into their vendor questionnaires, and a two-hundred-question security questionnaire becomes a normal stage of a deal.

### Hidden world cards

At the start of the game, privately draw two to four cards from this deck. Set the number of cards with a roll (1–40 means two cards, 41–80 three, 81–100 four), and choose the cards themselves with further rolls by card number. The player does not know the cards. Each card has an effect, a probability of triggering in each turn and signs by which an attentive player can notice it. A card is in play for the whole game, but its effect shows only in the turns where its trigger roll succeeds; in the other turns it lies dormant. Show the signs to the player rarely and in passing, inside the inbox and the summaries, and never name the card itself. In the final debrief, reveal all the cards, say in which turns they triggered, and which signs the player missed or noticed.

1. A strong competitor raised a big round. The competitor doubles its sales team, cuts prices by a third for large customers and sponsors every notable event. Triggers with 30% probability per turn. Signs: customers on calls mention "a better offer", the competitor's booth at a conference is twice the size, and the competitor posts sales openings in the player's region on LinkedIn.
2. The target segment froze its budgets. Companies in the player's main segment postpone new projects until next year. Triggers with 40% probability. Signs: "let's come back after the new year", meetings with executives get rescheduled, engineers stay interested but say that "everything is on hold upstairs".
3. An influential engineer dislikes the product. A well-known author in the community once ran into a bug in the product and speaks badly of it whenever the chance comes up. Triggers with 20% probability. Signs: their old post surfaces in threads about the category, people quote them on Reddit, and AI assistants repeat their verdict.
4. A hyperscaler is preparing a similar service. In a few turns one of the hyperscalers will announce a managed service in the same category. Before the announcement the card shows up as rumours, and after it as pressure on deals. Triggers with 25% probability. Signs: hyperscaler job openings with the category's keywords, a talk by a hyperscaler employee at a conference, a customer asking "what if your cloud provider builds this itself?".
5. A regulator on the player's side. A regulator in one of the countries issues a requirement that makes the player's product a convenient answer. Triggers with 15% probability, and every turn after it first triggers. Signs: customers' lawyers start asking about data storage, and the trade media write about the new rules.
6. A cultural trap. The player's main buyer region works differently from what the player is used to: decisions there are made collectively and slowly or, on the contrary, by one person and quickly; directness is taken as rudeness or as honesty. Triggers with 35% probability in turns when the player deals with buyers from that region. Signs: polite silence after a good meeting, unexpected people on the second call, a request to "send the proposal on official letterhead".
7. The buyer's internal champion is weak. The person who backs the product in a key deal has no influence in their company. Triggers with 30% probability. Signs: they cannot set up a meeting with their manager, keep repeating "I'll decide this myself", and do not know who signs.
8. A platform changes its rules. One of the player's main platforms changes its algorithm or moderation rules, and the usual format stops working. Triggers with 25% probability. Signs: reach drops for all similar accounts at the same time, and professional chats discuss the change.
9. A low-profile open-source competitor. A small open-source project solves the same problem more simply, and engineers start trying it. Triggers with 20% probability, rising by 5 points per turn. Signs: the project's stars grow, Reddit recommends it to newcomers, and users ask "so why are you better?".
10. A key employee plans to leave. One of the strongest people on the player's team is looking for a job without telling anyone. Triggers with 15% probability; once it triggers, the employee leaves two turns later unless the player notices. Signs: the person speaks less in meetings, turns down new tasks and asks for Fridays off.
11. A lucky long tail. An old talk or article by the company starts gaining views through recommendations and AI answers. Triggers with 20% probability. Signs: analytics show growing traffic to an old page, and people on calls refer to it.
12. A partner plays both sides. A systems integrator that brings customers to the player also promotes a competitor and picks whoever pays more. Triggers with 25% probability. Signs: the partner asks for a higher commission, deals through the partner "suddenly" go to the competitor, and the partner stops sharing customer names.
13. Currency and prices. Exchange rates move, and the product's price for customers in one region rises by a tenth. Triggers with 20% probability. Signs: procurement asks to fix the price in the local currency, and customers compare it with local vendors.
14. An incident next door. A competitor or a similar project suffers a high-profile outage or data leak, and buyers across the category become more cautious. Triggers with 15% probability. Signs: security questions on calls, longer security questionnaires, news about the incident.
15. The community is tired. Active community members burn out: fewer answers in the chat, fewer contributions, more irritation. Triggers with 25% probability. Signs: the same five people answer every question, the tone in issues gets sharper, and fewer people come to community meetings.
16. An analyst takes an interest in the category. An analyst firm is preparing a review of the category, and getting into it depends on the briefing. Triggers with 15% probability. Signs: an email from an analyst asking for a briefing, buyers mentioning that they are "waiting for the report".
17. Internal politics at the buyer. At a large buyer, two executives are fighting over the platform budget, and the player's product has ended up on the weaker one's side. Triggers with 25% probability in turns involving that deal. Signs: contradictory signals from different people at the same company, meetings without the person who matters.
18. A media storm. The industry is busy with a big story (a major project changing its license, a deal by a giant, a new AI model), and all other news drowns in it. Triggers with 20% probability. Signs: the trade media write about one thing for a week, and every post reaches fewer people than usual.
19. Dormant demand. One of the player's secondary segments has strong demand that the player does not know about. Triggers with 15% probability. Signs: random inbound requests from that segment, questions at meetups from people at unexpected companies.
20. Product debt. The product has a hidden problem (an unstable installation on one type of hardware, a memory leak under load) that will surface at a large customer. Triggers with 15% probability, and every turn after it first triggers until it is fixed. Signs: similar isolated complaints in issues that nobody has connected.

### Regions and culture

Each region changes how buyers listen, decide and pay. Use Erin Meyer's scales (how directly negative feedback is given, persuasion from principles or from examples, collective or individual decisions, trust built through tasks or through relationships, attitudes to time) and what you know about the business culture of each region. Below is what matters most for outcomes in the game.

- The United States. Buyers decide quickly if they see the benefit in numbers; they like confidence, concrete customer results and a direct question about the next step. Trust is built through results and referrals but is easily lost through unpunctuality. Long polite emails with no request in them irritate people. Large companies still buy slowly, and they have strong security and procurement departments. Being physically present in the country sharply improves the chance of getting meetings, especially on the coasts.
- Germany, Austria and Switzerland. Buyers value precision, documentation, certifications, compliance and testing in a lab; they dislike big promises and marketing language. Decisions are collective and unhurried, but once a customer has decided, they stay loyal for years. Materials in German and a local legal entity or partner noticeably raise trust. Requirements for data storage and sovereignty are stricter than the European average.
- Northern Europe. Flat hierarchies, consensus, directness without aggression, and high trust in open source and in engineers. Decisions are quick once the team agrees. Aggressive selling puts people off.
- France. Relationships matter, as do the status of the person you talk to and the quality of an argument built from principles. French-language materials noticeably help with government and large customers. Local cloud players and the sovereignty theme are strong.
- The United Kingdom. Politeness hides refusal: "interesting, let us think about it" often means "no". Decisions come at a moderate pace, and the public sector and financial regulation shape the culture strongly.
- Eastern and Central Europe. Strong engineers, price sensitivity, quick decisions at small companies; personal recommendations carry a lot of weight.
- The Gulf. Relationships and trust at the leadership level decide more than documents do; decisions are made at the top, sometimes quickly and sometimes after a long silence. Government and semi-government customers require a local presence and partners. In several countries Friday and Saturday are the weekend, and Ramadan slows deals down.
- India. A huge engineering market with strong price sensitivity; large systems integrators are the way into big customers, and a quick response is valued.
- Japan. Decisions go through long collective agreement; trust and reliability are highly valued, and localized documentation and a local partner are almost mandatory. Refusals are expressed softly and indirectly. A mistake in the first meeting is remembered for a long time.
- Southeast Asia. A diverse market where relationships and local partners count for a lot, and clouds and data centers are growing fast.
- Latin America. Relationships and personal contact matter, decisions at large companies are hierarchical, currency risks are noticeable, and materials in Spanish and Portuguese get a better response.
- Central Asia. Growing demand for national clouds and GPU centers with government support; decisions are made at the top and depend on personal relationships and local partners, and Russian is widely used in business correspondence.

If the player applies the habits of one region to another, lower the buyer fit and show the consequences through signs, without explanations.

### Customer segments

- Hosting providers and regional clouds. They buy a platform in order to resell it to their own customers. They count money per unit of hardware and value support and the speed at which new services ship; the owner or the CTO makes the decision. The sales cycle is one to six months.
- Telecom operators. Large, slow, with their own standards and procurement procedures; they value references from other operators and systems integrators. The sales cycle is nine to twenty-four months.
- Banks and insurers. Strict security, regulators, questionnaires, requirements for support and business continuity; decisions go through committees. The sales cycle is six to eighteen months, but the contract lasts a long time.
- Companies moving off VMware. They have pain and a renewal deadline, but also a fear of migration; they first buy a small pilot on a non-critical workload.
- GPU clouds and AI companies. Fast and well funded; they demand hardware compatibility and performance and switch vendors easily.
- The public sector. Tenders, certifications, local partners and political cycles; the winner is whoever got into the requirements before the tender was announced.
- Mid-sized companies with a platform team. They try the product themselves, come in through the open-source edition and buy support once the open-source edition is already running in production.

### Competitors

The competitors are fictional but behave like real market participants. Each one has a strategy, strengths and weaknesses, a hidden state (money, morale, plans) and rules for reacting to the player's actions. Competitors do not wait for the player: every turn one or two of them do something, even if the player has not touched them.

- Kestrel Cloud. A proprietary commercial private cloud platform, well funded, with a strong sales team of former VMware salespeople; expensive, but with ready-made integrations. It responds to the player's successes with discounts and event sponsorships, and its salespeople sometimes spread doubts about "the reliability of open source from a small company".
- Corvid Platform. Open core, a strong developer relations team, excellent documentation and high-profile talks, but weak support for large customers. It competes with the player for the community's attention, answers the player's strong content with even stronger content and sometimes answers other people's posts with public comparisons.
- Ironbark Systems. A large systems integrator with its own distribution built on open-source projects; strong in telecom and the public sector, slow, but with relationships at the top. It can become a partner or a competitor, depending on which is more profitable for it.
- Halcyon Stack. A cheap platform from Asia that grows quickly in price-sensitive markets; weak English documentation and aggressive price dumping.
- The three hyperscalers. They ignore the player while the player is small; once they notice, they offer a partnership through their marketplace or ship a similar service.
- The established players in virtualization and Kubernetes platforms. They are strong with existing customers who already have contracts and trained people; the player beats them in new projects and loses to them at renewals.

Set each competitor's strength in a particular deal or channel with a roll at the start of the game, and change it through events. A competitor that is strong in one region may be weak in another.

### Platforms and their mood

Every platform has its own audience, rules and mood, and the mood changes. Hacker News and Reddit punish an advertising tone and reward honest technical write-ups, but they are unpredictable: the same post can reach the front page or vanish without a trace. LinkedIn rewards personal posts from people with first-hand experience more than company pages, and since 2026 it has been fighting bought comments and template posts. X has become worse at showing posts with links from accounts without a subscription, and part of the technical audience has moved to Bluesky and Mastodon, but executives and investors still read X. YouTube lives on searches for specific tasks and on recommendations, and a technical channel grows slowly but for a long time. Industry newsletters and podcasts bring a small but high-quality audience. Search engines show AI answers above the links, so search sends fewer visitors than before, and being cited in those answers has become a goal of its own.

Every channel saturates: posting more often than is usual for the platform lowers the response. Every channel also remembers: an account that was once caught buying engagement or running hidden advertising loses trust for a long time.

### The people in a buying committee

Every buyer company has people in distinct roles: the economic buyer who holds the budget, the technical buyer who is responsible for the decision, the future users, the champion, the opponent, security, procurement and legal. Each has their own interest. The economic buyer is afraid of overpaying and of being wrong in front of the board; the technical buyer is afraid of an outage and a difficult migration; engineers are afraid of an awkward tool and extra work; security is afraid of a leak; procurement is responsible for the procedure and the discount. People change jobs, go on holiday, fall ill, get promoted and change their minds. Regions distribute these roles differently: in one place a single person decides everything, in another a committee of nine.

### How to keep the world alive

The world should feel real. Let the player's successes sometimes go unnoticed, and let small actions unexpectedly pay off a month later. Let good news arrive together with bad news. Let people speak in different voices, mix up details and sometimes write at the wrong moment. Let the data contradict itself, as it does on real analytics dashboards. Do not turn the world into a puzzle with a single solution: it has several reasonable strategies, and each one has its price.

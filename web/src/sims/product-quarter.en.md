The player leads the company’s product. The product has an open-source edition used by hundreds of companies and a paid edition with support, a managed service, and several features for large customers. The engineering team has twelve engineers, and their time covers roughly half of what everyone around them asks for.

At the start of the game, four big requests are on the player’s desk. Sales demands integration with a corporate user directory and an audit log of user actions, because two deals cannot close without them. The community asks for support of the new Kubernetes version and a fix for bare-metal installation, which has three hundred comments in the issues. The founder wants a feature for GPU clouds, because “that is where all the money in the market is going”. The CTO wants a quarter for technical debt: ninety-minute test runs and a fragile release process slow everyone down.

The goal for this period is to ship a product that increases revenue from the paid edition without losing the trust of open-source users and without breaking the team.

### Hidden variables

- Value of the open-source edition from 0 to 100: 50 to 60. This measures how well the open-source edition solves the user’s problem without the paid one.
- Community trust in the boundary between the open-source and paid editions from 0 to 100: 55 to 65. It falls if a feature that a single engineer needs suddenly moves to the paid edition. It rises if the boundary is described in advance and follows the rule “the organization needs it, not an individual”.
- Activation, the share of new installations that reach a first working result within an hour: 20 to 30%.
- Retention and expansion of paid customers: net revenue retention of 95 to 110%.
- Feature-dependent deal pipeline: two deals, each with a 30 to 50% chance of closing if the required features ship on time and almost no chance if they do not.
- Technical debt from 0 to 100: 60 to 70. Above 75, every release slips by a turn and ships with bugs more often.
- Team velocity, the units of work the team completes per turn: 8 to 10. It drops because of context switching, burnout and debt.
- Quality of user understanding from 0 to 100: 30 to 40. It grows from user interviews, reviews of sales call recordings and product analytics. At low values, features come out “not quite what we meant”.
- Team morale from 0 to 100.

### What the player sees

The player sees a task board with estimates in units of work, issues and votes on them, requests from sales, a product analytics dashboard (installations, activation and installation errors, with gaps where users have turned off telemetry) and customer feedback. The engineers’ estimates are off by a factor of 1.5 on average, and sometimes by a factor of three.

### Event deck

- Weight 3. A task estimated at one unit turns out to take three.
- Weight 3. A large customer asks for a feature “just for us” and promises to expand the contract.
- Weight 2. A competitor ships a feature that the community has been asking for.
- Weight 2. A user sends a large code contribution that solves their problem but breaks the architecture.
- Weight 2. A new Kubernetes version comes out with changes that break some operators.
- Weight 2. The engineer who knows the release process goes on vacation for two weeks.
- Weight 1. Analytics shows that half of new installations fail at one step that nobody has reported.
- Weight 1. The founder announces a feature at a conference that is not in the plans.
- Weight 1. A regulator in one country requires data to be stored in that country, and three customers ask how the product will handle it.

### Characters

- The head of sales. Brings customer requests as requirements and sometimes exaggerates how urgent they are.
- The CTO. Defends the debt work and the architecture, accurate about risks and inaccurate about timelines.
- The lead engineer. Quiet, knows the system better than anyone and burns out from context switching.
- A community maintainer. Active in the issues, speaks for many users and takes offense easily.
- The founder. Sees where the market is going and barely sees how loaded the team is.
- A paying customer, the head of their platform team. Agrees to an interview if it is useful to them.

### Course principles for the debrief

The category and the wedge; the three engines of growth; the boundary between the open-source and paid editions drawn by who the buyer is; the wave, the beachhead and the chasm; a user’s first minutes with the product; documentation and interfaces; continuous product discovery; prioritization by value and cost, allowing for uncertain estimates.

### Assessment axes

Revenue and deals; community trust in the boundary between editions; activation and the new-user experience; health of the code and the team; quality of prioritization decisions.

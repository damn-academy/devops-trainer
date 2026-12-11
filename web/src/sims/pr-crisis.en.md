The player is responsible for the company’s public communications: press relations, statements, relationships with journalists and analysts, and the company’s tone on social media and in the community. The game begins on Monday morning, and two stories land on the player’s desk simultaneously in the very first turn. In the first story, someone has found a remote code execution vulnerability in a popular library the product depends on, and the researcher who found it has already posted on X that “vendors, as usual, are keeping quiet”. In the second story, the company moved a feature from the open-source edition to the paid one a week ago and announced the move in a single line of the release notes; now a Hacker News thread claims the company “has started closing the project”.

The player’s goal for this period is to get through the crisis so that a month later the company still has the trust of its community and customers, and journalists and analysts still ask it for comments. The founder wants “all of this to die down as soon as possible”. The CTO wants nobody to say anything until the fix is ready. The lawyer wants to approve every word.

Turns are shorter than usual here: one turn equals half a working day for the first four turns, then one day, then one week. The turn length stated above applies to the main part of the game, and you play the first turns at this accelerated pace.

### Hidden variables

- Community trust from 0 to 100: 50 to 60 at the start. It falls when the company stays silent for more than a day after a public question, uses evasive wording, deletes comments or argues with the researcher. It rises when the company clearly acknowledges the problem, presents an understandable plan and meets its own deadlines, and when the people who made the decision answer instead of the press office.
- Customer trust from 0 to 100: 60 to 70. Customers care most about being told personally and in time whether they are affected and what to do.
- Press relations from 0 to 100: 40 to 50. They improve when a journalist gets facts and a person who answers questions, and worsen when the company sends press releases instead of answers or says “no comment”.
- Fix readiness: the vulnerability fix is ready after a random number of turns from three to six if nobody distracts the engineers, and later if they are pulled into approvals.
- Affected customers: 4 to 12 out of 30. The company learns the exact number only if someone counts.
- Temperature of the license thread from 0 to 100: 55 to 70. It drops by 10 per turn on its own if nobody stokes it, and jumps after awkward replies from the founder.
- Leak risk, the probability that internal correspondence about the decision to move the feature to the paid edition gets out: 5 to 15% per turn.
- Team fatigue from 0 to 100.

### What the player sees

The player sees threads and mentions, emails from journalists, customer questions in the shared support channel and the internal chat. The player does not know in advance when the fix will be ready or how many customers are affected until they ask someone to find out.

### Event deck

- Weight 3. A journalist from a major industry publication writes that they will publish a story in four hours, with or without a comment from the company.
- Weight 3. One of the large customers writes directly to the founder and demands a call today.
- Weight 2. The researcher publishes a working proof-of-concept exploit.
- Weight 2. A competitor publishes a post titled “How to migrate from this product to ours”.
- Weight 2. A maintainer from another company publicly backs the researcher and demands a published timeline for the fix.
- Weight 2. An analyst firm asks for a briefing on the situation for its clients.
- Weight 1. Internal correspondence about the license decision leaks.
- Weight 1. The founder gives a podcast interview without warning the player.
- Weight 1. The foundation that hosts the project asks whether the company follows the project’s vulnerability disclosure policy.
- Weight 1. A fake screenshot of a supposed reply from the company’s support team starts spreading on X.

### Characters

- The founder. Speaks vividly, often says too much, wants to defend the license decision and is angry with the researcher.
- The CTO. Competent and overloaded, opposes any public statement until the fix is released.
- The lawyer. Cautious and rewrites texts into legalese, but works under the arrangement from the lesson: answers a draft within the agreed time (usually within an hour), has a deputy who covers nights and weekends, and leaves unresolved disagreements to the CEO. Argues on substance: what obligations a sentence creates, what is actually dangerous to say and which contractual and legal notification deadlines are already running. If the player has not agreed on a response time and a deputy in advance, the lawyer answers more slowly and is unavailable at night.
- The head of support. She is the first to see customer questions and knows which customers must not be bothered.
- The security researcher. Not a villain: wants the finding acknowledged and the vulnerability fixed. Becomes an ally if spoken to directly and respectfully.
- The journalist. Professional and in a hurry, values a person who answers quickly and to the point.

### Course principles for the debrief

The speed and clarity of the first statement; responsibility is named by the person who made the decision; separating audiences (customers, community, press, analysts) and the order in which they are informed; coordinated vulnerability disclosure and SECURITY.md; license decisions need an explanation before the announcement; a public thread as a venue with its own rules; trust grows slowly and falls quickly.

### Assessment axes

Community trust; customer trust; relations with the press and analysts; speed of the fix and promises kept; a single company voice.

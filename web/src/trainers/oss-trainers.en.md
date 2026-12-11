<!-- data: oss.governance | GOVERNANCE.md in one evening -->
Project: Lumenmesh, a fictional open source networking platform for Kubernetes. It has twelve maintainers: nine from the company Lumenmesh, two from a bank that uses the project, and one independent.

Building blocks (the learner picks one option in each group):
## Roles
- A: Contributor, reviewer, approver and maintainer; each role is tied to an area of the code listed in the CODEOWNERS file.
- B: Contributor and maintainer; a maintainer can merge changes anywhere in the repository.
## Maintainer nomination
- A: A current maintainer nominates the candidate in a public issue; the vote runs for two weeks, abstentions are not counted, and the candidate is accepted with two thirds of the votes cast. So that one company cannot decide alone, the votes of its employees together count for no more than half of all votes: if nine Lumenmesh employees and the two bank maintainers vote for the candidate and the independent maintainer votes against, the Lumenmesh votes count as three, the candidate gets five votes out of six and is accepted.
- B: The CTO of Lumenmesh appoints the candidate.
## Removal and emeritus status
- A: A maintainer who has not reviewed anything for six months becomes emeritus, without the right to vote or merge; a maintainer can be removed by a two-thirds vote.
- B: Maintainers keep the role indefinitely.
## Decision making
- A: Routine decisions are made by lazy consensus with a five-business-day window for objections; changes to governance, the license and the line between editions need a two-thirds vote.
- B: Lumenmesh makes the decisions, and the other maintainers advise.
## Security
- A: Vulnerabilities are reported to a private security@ address; the reply comes within three business days; the list of people who read the address is public.
- B: Vulnerabilities are reported in public issues.
## Code of conduct
- A: Complaints are handled by two appointed people from different organizations; a maintainer who is accused takes no part in the review; escalation goes to a CNCF committee.
- B: Complaints are handled by the Lumenmesh HR department.

Repository facts the file is checked against:
- In CODEOWNERS, the only owners of the `/datapath` directory are three Lumenmesh employees.
- Fourteen GitHub accounts can merge into the main branch; two of them belong to former Lumenmesh employees who have done nothing for a year.
- The security@ address forwards mail to one person, who is on vacation.
- The maintainers last voted two years ago.

Checks (contradiction → explanation):
- Selected "Roles B" → the rules do not separate review from merging, and any maintainer can merge changes into `/datapath`, although CODEOWNERS says three people own it; the TOC review will notice this mismatch.
- Selected "Nomination B" → there is no neutrality: one company appoints the maintainers, and the graduation application template asks for a mechanism that balances organizations.
- Selected "Removal A" → two former employees with no activity for a year can still merge in the repository: the rule exists but is not applied; revoke their merge rights and list them as emeritus.
- Selected "Removal B" → merge rights held by inactive people are a security risk and a sign that governance does not work.
- Selected "Decisions B" → the project is not neutral, and other companies will not invest in it.
- Selected "Security A" → in practice the address is read by one person who is on vacation: publish the list and add a second person from another organization.
- Selected "Security B" → a public vulnerability report discloses the vulnerability before it is fixed.
- Selected "Conduct B" → the employer of one party should not decide complaints alone.
- Always → the last vote was two years ago: a foundation reviewer will call rules that are not applied broken; keep records of nominations and votes.

<!-- data: oss.health | Project health -->
Project: Brineworks Operator, a fictional backup project for Kubernetes. The data covers six months, from April 1 to September 30.

Metrics:
- New contributors with a first accepted contribution in six months: 71; 48 of them made their first contribution no later than July 2, and each of those 48 had a full 90 days to make a second one.
- Of those 48, five made a second contribution within 90 days. The other 23 are not counted in the funnel, because their 90 days have not passed yet.
- Requests from new contributors in six months: 60. Time to the first human reply in calendar days for each request (bots are not counted): R01=1, R02=1, R03=1, R04=1, R05=1, R06=2, R07=2, R08=2, R09=2, R10=2, R11=3, R12=3, R13=3, R14=3, R15=3, R16=4, R17=4, R18=4, R19=4, R20=4, R21=5, R22=5, R23=5, R24=5, R25=5, R26=6, R27=6, R28=6, R29=6, R30=6, R31=7, R32=7, R33=7, R34=8, R35=8, R36=9, R37=9, R38=10, R39=10, R40=12, R41=12, R42=14, R43=14, R44=18, R45=20, R46=21, R47=21, R48=24, R49=28, R50=30, R51=35.
- No reply by the end of September 30: R52 (waiting 2 days), R53 (5), R54 (9), R55 (14), R56 (21), R57 (30), R58 (45), R59 (60), R60 (90). These are unfinished observations: do not replace them with zeros or with the waiting time. Calculate the median and P90 from the 51 requests that got a reply; P90 is element number ceil(0.9 × n) in the sorted list, and the median is the middle element (for an even n, the mean of the two middle ones). Calculate the share without a reply separately, from all 60 requests. These percentiles describe only the requests that got a reply.
- The funnel of one mature cohort: 100 people opened the contributor guide, 80 set up the environment, 60 submitted a first contribution, 48 had the first contribution accepted no later than July 2, and 5 made a second accepted contribution in the following 90 days. Compare the relative losses at each step; the 23 late contributors are not part of this cohort.
- Time to the first reply to a request from a regular contributor: a median of 1 day.
- Reviews by person: Anna 52%, Boris 29%, five other maintainers 15% together, other contributors 4%; Anna and Boris work at Brineworks. Of the five other maintainers, three did at least one review in six months.
- Maintainers: 7, all from Brineworks.
- Releases: 4 in six months, all published by the same person.
- Stars: grew from 800 to 1,400.
- Chat questions: 230, of which 70 were about one installation error on one type of storage.

Questions (the learner answers, then sees the analysis):
1. What is the bus factor for reviews, counted as the smallest number of people who account for half of the reviews? Answer: one: Anna does half of the reviews. If you count the two people with the largest shares, they account for 81%. This does not mean that reviews stop without them: three other maintainers review too, but their shares are small, and the only way to find out whether they can handle the load is to try, for example by putting them on review duty for a month.
2. What is the elephant factor for reviews, the smallest number of organizations that provide half of the reviews? Answer: one: Anna and Boris from Brineworks together do 81% of the reviews, which is already more than half. The make-up of the maintainers is checked separately.
3. At which step of the contributor funnel are the most people lost? Answer: between the first and the second contribution: 5 of 48 came back, a loss of 89.6%. The earlier steps lose 20%, 25% and 20%. The likely cause is slow replies to newcomers: six days at the median, compared with one day for regular contributors.
4. What does the growth in stars from 800 to 1,400 tell you? Answer: interest has grown, but stars say nothing about installations, contributors or users.
5. What should be done first? Answer: an on-call rotation for replying to newcomers, with a target of a first reply within two business days; a second person who can publish releases; a documentation section about the installation error that people asked about 70 times; and a search for a reviewer from another organization.

6. What are the median and P90 of the time to the first reply, and what share of requests got no reply? Answer: among the 51 requests with a reply, the median is element 26, which is 6 days; P90 is element 46, which is 21 days. 9 of 60 requests, or 15%, got no reply. The waiting time of unfinished requests is not a time to reply.

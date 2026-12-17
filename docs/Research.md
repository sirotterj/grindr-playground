# Why these seven experiments

The product question is what gets someone from interest to a conversation that both people want. A viewer might want to flirt, find a date tonight or make friends in a new city. Those intentions can change during the same chat.

## What informed the work

| Evidence | Decision in this build |
| --- | --- |
| Grindr’s [culture memo](https://www.grindr.com/culture) emphasizes what people do outside the app. Its [2026 roadmap](https://www.grindr.com/2026-product-roadmap) already describes Wingman search and a prioritized inbox. | We used search as a starting point. The experiment is where to hand control back. A person can look around, select recipients, revise a greeting and decide whether to send. |
| In the [Edge launch announcement](https://investors.grindr.com/news/news-details/2026/Grindr-Announces-Global-Launch-of-Edge-Its-AI-Powered-Premium-Tier-for-More-Action-Less-Effort/default.aspx), George Arison describes discovery, compatibility and reconnection as reasons to personalize the experience. | Their Type explains the preference overlap. Same Page checks mutual intent in an existing chat. Neither treats a preference as permission to make contact. |
| [Pew’s US survey](https://www.pewresearch.org/internet/2023/02/02/the-who-where-and-why-of-online-dating-in-the-u-s/) found overlapping motivations for dating apps, including friendship, casual sex, dating and long-term relationships. | Same Page allows several answers and keeps unshared ones private. Worth the Trip can start with coffee or an art show as easily as a party. |
| Fitzpatrick and Birnholtz [interviewed 22 Grindr users](https://socialmedia.northwestern.edu/wp-content/uploads/2020/12/birnholtz_fitzpatrick_18.pdf) about moving between profiles, conversations and meeting in person. Their research describes how expectations get negotiated along the way. | Heat supplies something specific to reply to. Later proposes a time as a question. Either person can steer the conversation elsewhere. |
| [SCRUFF Match](https://support.scruff.com/portal/en/kb/articles/scruff-match-singles-faq-6-12-2023-1) uses mutual selection. [Hinge’s Your Turn Limits](https://help.hinge.co/hc/en-us/articles/31662181659027-What-is-Your-Turn-Limits) asks people to address waiting conversations before starting more. | Tap Together requires a shared pick. Wingman caps each send at three reviewed recipients. We would measure attention costs on the receiving side, too. |

These sources informed design choices. The survey spans several services, the interview sample is small and older, and other apps have different audiences. None establishes demand for these features.

## Who would use it?

These are fictional situations drawn from the evidence. They describe someone’s goal in the moment. Age, build, appearance and tribe do not determine that goal.

| Situation | What helps | What could go wrong |
| --- | --- | --- |
| He likes showing off and wants to see who reacts. | **Heat** lets a viewer notice the smile in an eight-second clip and reply about it. A Tap is enough, too. | Watch time rises while meaningful replies stay flat. |
| He rarely starts chats because he expects rejection. | **Their Type** explains why his stated profile fits someone’s preferences. | He mistakes a match on fields for a personal like. |
| He enjoyed the last hookup and would also go on a date. | **Same Page** lets both people choose privately. It reveals only their overlap. | A shared pick feels like an obligation. |
| He has twenty minutes and wants to know who is nearby. | **Wingman** turns a plain-language request into a shortlist. Sending requires a separate action. | A time saver for him becomes unwanted attention for others. |
| They keep missing each other after work. | **Later** compares availability and drafts an invitation for one shared opening. | Someone assumes the draft confirms a date or shares a calendar. |
| He is traveling alone and wants a local friend. | **Worth the Trip** finds overlapping plans and offers places to meet in chat. | A friendly introduction reads like a sexual invitation. |
| Two partners want to meet someone together. | **Tap Together** gives them an hour to choose independently. Only a shared choice sends a Tap. | The recipient is unsure who will read his reply. |

## What would count as evidence?

Start with **Heat**. Compare the usual grid with the same grid plus Heat, keeping eligibility and ordering comparable. Count the share of assigned adults who start a new conversation and receive a human reply within 24 hours. Include ordinary chats and people who never open a clip. This catches activity that simply moved between surfaces. Compare seven-day return, blocks and reports per new conversation.

For established chats, compare **Same Page** and **Later** separately with ordinary messaging. Ask each participant privately whether a plan was made within seven days. Count only pairs who both say yes. Check whether either person felt pressured and whether they understood what was visible.

Three agent reviews explored five fictional perspectives. The [technical review](Final-review.md) checks whether the interface behaves as intended. Neither exercise involved participant interviews or measured a change in engagement.

[Walkthrough](Experiments.md) · [Illustrated briefs](prds/README.md) · [Build process](How-this-was-built.md)

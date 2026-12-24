# What we built, and why

Every feature on the climate shelter finder, in a few lines each. "See the code" opens the exact files that made it.

We say so when a source only partly fits, or when we could not find one.

## New features

### Will I make it before it closes?

- **Why:** The closest open building is no help if it locks before you get there.
- **What and how:** The page compares your trip time with the closing time. If you would arrive too late, it picks the next place and tells you why.
- **Why this way:** We could have just shown closing times, but then a cold person has to do the math.
- **Source:** [Neutens and others, 2012, on opening hours and access to public services](https://ideas.repec.org/a/eee/jotrge/v25y2012icp128-140.html). The study shows opening hours change who can reach a service. It did not test a feature like this one. **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/pull/3/files)**

### Tonight plan

- **Why:** For about 37 hours a week, nothing on our list is open, mostly in the middle of the night. The page used to stop at "Nothing is open."
- **What and how:** It now gives five steps in order: 911, 211, the Edmonton shelters with tonight's last bus, the 24-hour help phones, and what opens first.
- **Why this way:** A short list in order beats a page of links when someone is cold and stressed.
- **Source:** [Zhang and others, 2019, on hypothermia and temperature](https://pmc.ncbi.nlm.nih.gov/articles/PMC6765826/). The study found 72% of hypothermia cases came on days warmer than -15 °C, so this is needed on ordinary winter nights too. **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/pull/4/files)**

### Power outage mode

- **Why:** In an outage, a building without a generator is as cold and dark as home.
- **What and how:** Press Outage and the buildings with a backup generator come first, with the number for downed lines and a warning about heating with an oven or barbecue.
- **Why this way:** The county told us who has a generator, but not that those buildings open in an outage. So the page says to call first instead of promising.
- **Source:** [Casey and others, 2020, on power outages and health](https://pmc.ncbi.nlm.nih.gov/articles/PMC7749027/). The review links outages to carbon monoxide poisoning and illness from heat and cold. **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/pull/5/files)**

### Open buildings on the first phone screen

- **Why:** On a phone, you had to scroll past a map before you saw a single building.
- **What and how:** Three open buildings now show right away, with a button for the rest.
- **Why this way:** It works even if you do not share your location, which some people will not want to do.
- **Source:** [Nielsen Norman Group, on scrolling and attention](https://www.nngroup.com/articles/scrolling-and-attention/). People spend 57% of their viewing time on the first screen. This is industry research, not a journal. **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/pull/6/files)**

### Print my list

- **Why:** Not everyone has a phone, data or power.
- **What and how:** Type an address and print one page: the 8 closest shelters, their hours, what each is good for, phone numbers and the QR code. A library or front desk can print it for someone.
- **Why this way:** A list made for your address leaves out places you could never get to.
- **Source:** [Noar and others, 2007, on personalized print](https://pubmed.ncbi.nlm.nih.gov/17592961/). [Raven and others, 2018, on phones and older homeless adults](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6305882/). Personalized print helps a little more than general print. The effect is real but small. In the phone study, most phones were not smartphones. **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/pull/7/files)**

### One QR code and a poster

- **Why:** People need to find this without knowing it exists. The county can put it on a wall.
- **What and how:** One code for everything. Scan it, the site opens, and the map saves to your phone so it works later with no signal. There is a Stop button because the map is 11 MB.
- **Why this way:** One code is easier to print and look after than one per building or bus stop.
- **Source:** [Lyon hospital QR code pilot, 2022](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9610108/). [CDC, 2025, on why people did not use cooling centres](https://www.cdc.gov/mmwr/volumes/74/wr/mm7414a4.htm). In the CDC survey, many people who skipped cooling centres did not know about them. For QR codes, we only found proof that posters can work, not that most people scan them. **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/pull/7/files)**

### Search engines and AI can find it

- **Why:** Someone will type "I'm cold in Strathcona County" into Google or ChatGPT, not our web address. We were telling them all to stay away.
- **What and how:** We took that block off and added plain pages for cold, heat, smoke, outages and overnight, written in the words people use.
- **Why this way:** Most AI crawlers cannot run the code behind our main page, so to them it looked empty. Nobody has to install anything.
- **Source:** [Aggarwal and others, 2024, on what AI search quotes](https://arxiv.org/abs/2311.09735). [Vercel, on AI crawlers and JavaScript](https://vercel.com/blog/the-rise-of-the-ai-crawler). The study found the way a page is written can raise how often AI quotes it by up to 40%. No one can guarantee we get picked. **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/pull/8/files)**

### Nightly check of the county's website

- **Why:** If the county changes its hours and we do not notice, we send someone to a locked door.
- **What and how:** Every night it reads the county's pages. If one changed, GitHub emails you the building's name, whether its hours changed, and the old and new lines. If it was the hours, our page says to call that place first until you deal with it.
- **Why this way:** It tells a person instead of changing the hours by itself, because a computer can misread a page.
- **Source:** We looked and found no study on this. It is common practice, not proven science. **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/pull/9/files)**

### AI connector

- **Why:** Some people already ask ChatGPT or Claude for everything.
- **What and how:** The assistant can ask our list directly, so it gives real hours instead of guessing. It now knows if you can make it in time, what to do at night, and what to do in an outage.
- **Why this way:** It reads the same information as the page, so the two cannot disagree. Being listed inside the apps still needs accounts.
- **Source:** We found no study that fits this one. **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/pull/10/files)**

### One place to update, and a switch for every feature

- **Why:** This has to survive after the course ends, when someone else looks after it.
- **What and how:** Change the hours in one file and everything else updates. Each feature has its own on and off switch, so you can drop one without breaking the rest.
- **Why this way:** We could have used a database, but that needs an account, a password and someone to run it.
- **Source:** [Mahdavi-Hezaveh and others, on feature switches](https://arxiv.org/abs/1907.06157). Switches are common, but the study says old ones pile up. If you drop a feature for good, delete it. **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/pull/2/files)**

### Correct holidays, buses and generators

- **Why:** The old page could promise a Christmas bus that does not run.
- **What and how:** It now works out holidays for any year, with that day's bus service and opening hours. We also added The Pointe, Festival Place, and which buildings have generators.
- **Why this way:** Where the county's website and what they told us did not match, we used the earlier closing time. Early is safer than locked out.
- **Source:** [Neutens and others, 2012, on opening hours and access to public services](https://ideas.repec.org/a/eee/jotrge/v25y2012icp128-140.html). **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/pull/1/files)**

## Features we already had

### What is open right now

- **Why:** A list of buildings does not help if half of them are closed.
- **What and how:** The page checks the time and sorts every building into open, closed or call first, with the closing time beside it.
- **Why this way:** If we are not sure of the hours, it says call first. It never guesses.
- **Source:** [Neutens and others, 2012, on opening hours and access to public services](https://ideas.repec.org/a/eee/jotrge/v25y2012icp128-140.html). **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/commit/1bccb86e8aaf613b1997f221e24e1628c52a6750)**

### Overnight shelters

- **Why:** Day buildings close, and the county's own card lists no overnight shelter inside the county.
- **What and how:** A second tab lists the Edmonton shelters, who each one takes, whether pets can come, and the last bus.
- **Why this way:** Being honest that they are in Edmonton lets people leave before the last bus.
- **Source:** [Zhang and others, 2019, on hypothermia and temperature](https://pmc.ncbi.nlm.nih.gov/articles/PMC6765826/). **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/commit/1bccb86e8aaf613b1997f221e24e1628c52a6750)**

### Map with the county outline

- **Why:** Names and addresses mean little if you do not know the area.
- **What and how:** Every place is on a map, with a different mark for open, closed and call first.
- **Why this way:** The marks differ in shape as well as colour, so you do not need to see colour to read them.
- **Source:** [CDC, 2025, on why people did not use cooling centres](https://www.cdc.gov/mmwr/volumes/74/wr/mm7414a4.htm). About 1 in 5 people who skipped cooling centres were not sure where they were. **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/commit/7ff1a35120110567704fee748632e56fcbf42fcf)**

### The way there

- **Why:** Knowing a place is open is only half of it. You still have to get there.
- **What and how:** It draws the route to the closest place with the time to walk or drive, and one button opens it in your own map app.
- **Why this way:** We let Google or Apple Maps do the turn-by-turn, because they already do it well.
- **Source:** [CDC, 2025, on why people did not use cooling centres](https://www.cdc.gov/mmwr/volumes/74/wr/mm7414a4.htm). 31% of people in the survey said transportation was a problem. **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/commit/5ce2b962d0af0388751f0ad0e49d465f5f81db08)**

### Search by address or hamlet

- **Why:** Not everyone wants to share their location, and some people are looking for someone else.
- **What and how:** Type an address or a hamlet name and the list sorts by distance from there.
- **Why this way:** It replaced a dropdown of areas, which was too rough for a county this big.
- **Source:** [Nayak and others, on distance to cooling centres in New York State](https://stacks.cdc.gov/view/cdc/157939). Rural residents there lived about 18 miles from a cooling centre, so distance matters. **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/commit/208d9c8953e0ebaa742141ad1894cd1ea6070a14)**

### Cold, heat, smoke and outage buttons

- **Why:** A warm building is not always a cool one or a smoke-free one.
- **What and how:** Pick what you need and the list changes to match.
- **Why this way:** We only say a building is good for something if the county confirmed it. No building is confirmed for smoke yet, and the page says so.
- **Source:** [Health Canada guidance on cleaner air spaces](https://www.canada.ca/en/health-canada/services/publications/healthy-living/guidance-cleaner-air-spaces-during-wildfire-smoke-events.html). **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/commit/8542dab2716ab28f9163997f4165e486c26ba824)**

### Live weather, air quality and alerts

- **Why:** People do not always realise how bad it is outside.
- **What and how:** A strip at the top shows the temperature, the air quality index and any official alert, and suggests the right button.
- **Why this way:** It uses Environment Canada's own numbers, so we are not inventing a warning.
- **Source:** [Stieb and others, 2008, the study behind the index](https://hero.epa.gov/reference/620207). **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/commit/8542dab2716ab28f9163997f4165e486c26ba824)**

### Works with no signal

- **Why:** Storms and fires can take out power and cell service together, right when this is needed.
- **What and how:** After one visit, the list and hours open with no connection.
- **Why this way:** You do not have to install an app or plan ahead.
- **Source:** [Anderson, Barford and Barford, 2020, on wildfires and cell service](https://pages.cs.wisc.edu/~pb/wildfires_final.pdf). In the 2019 California fires, losing power was the main threat to cell service. **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/commit/c53b3d7e52cc44d345998f0123e2f9fe3c9d85a6)**

### Save the map

- **Why:** A list with no map is hard to use in a place you do not know.
- **What and how:** One button saves the whole county map on your phone.
- **Why this way:** It asks first because the file is 11 MB, which matters if you pay for data.
- **Source:** [Anderson, Barford and Barford, 2020, on wildfires and cell service](https://pages.cs.wisc.edu/~pb/wildfires_final.pdf). **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/commit/98352b25868139a2e4cc2e18e6bd56391aef70e3)**

### Keep the way

- **Why:** Signal can drop halfway there.
- **What and how:** Your last route stays on the phone, your dot keeps moving, and it can tell you which direction to walk.
- **Why this way:** It is kept on your phone only, never sent to us, and clears itself.
- **Source:** [Anderson, Barford and Barford, 2020, on wildfires and cell service](https://pages.cs.wisc.edu/~pb/wildfires_final.pdf). **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/commit/6c05f15ea5d8e011484caecfe992bcf99f82473c)**

### Send to a phone

- **Why:** Sometimes a friend, parent or worker finds the place, not the person who needs it.
- **What and how:** One tap sends the name, address, hours and phone number as a short text.
- **Why this way:** It uses your phone's own share button, so we never see a phone number.
- **Source:** We found no study that fits this one. **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/commit/e62c568fd65d8057d205f7da2700660abb3b15e0)**

### Places to cool down

- **Why:** We did not want to guess which buildings are good in a heat wave.
- **What and how:** The buildings the county names on its own heat page are marked for heat.
- **Why this way:** If the county did not name it, neither do we.
- **Source:** [The county's heat page](https://www.strathcona.ca/council-county/news/heat-wave/). **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/commit/9d654b0ed82af8f002e5cf499b639d88e08c8efa)**

### Alberta time

- **Why:** Alberta stopped changing its clocks. Older phones may not know that, and would show the wrong hours.
- **What and how:** The page works out Alberta time by itself instead of trusting the phone.
- **Why this way:** An hour off could mean a locked door.
- **Source:** This is a fix for accuracy, so there is no study for it. **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/commit/b17066cd9e58b23ce79da24475ab8dbbafba42cb)**

### Coverage page for county staff

- **Why:** The county may want to know who is too far from any shelter.
- **What and how:** A separate page shows how far people can drive to an open building, hour by hour, and where the gaps are.
- **Why this way:** It uses real driving times, not circles on a map.
- **Source:** [Nayak and others, on distance to cooling centres in New York State](https://stacks.cdc.gov/view/cdc/157939). [Neutens and others, 2012, on opening hours and access to public services](https://ideas.repec.org/a/eee/jotrge/v25y2012icp128-140.html). **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/commit/118f843a8b3a73c7c577e4c2deeceef0d8f3e5c3)**

### Open data

- **Why:** Other apps and the county's own site may want this list.
- **What and how:** The whole list is in one file that anyone can read, with the rules for using it safely.
- **Why this way:** It is made from the same information as the page, so nobody has to keep a second copy.
- **Source:** We found no study that fits this one. **[See the code](https://github.com/sarthak-sharma2003/climate-shelters/commit/a6a38e1d8008d1eb6e5efee24a993cf2fb399013)**

## Still open

- **Questions and mistakes we found for the County** are in [INCONSISTENCIES.md](INCONSISTENCIES.md).
- **Do the generator buildings open to the public in an outage?** We know which ones have a generator, not whether the doors will be open. The Outage list says to call first until the County confirms it.
- **Pick the final web address before printing posters.** The QR code has the address inside it.
- **Bus times** came from a schedule that ran to 12 December 2026, so they need a fresh check.

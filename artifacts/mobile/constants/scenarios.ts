export type ScenarioCategory =
  | "Daily Life"
  | "Restaurant"
  | "Medical"
  | "Transportation"
  | "Shopping"
  | "Work"
  | "Emergency"
  | "Social"
  | "Travel"
  | "Phone Calls";

export interface Scenario {
  id: string;
  title: string;
  category: ScenarioCategory;
  icon: string;
  text: string;
}

export const SCENARIOS: Scenario[] = [
  // Daily Life
  {
    id: "dl_01",
    title: "Morning Coffee Order",
    category: "Daily Life",
    icon: "☕",
    text: "Hi, can I get a large iced coffee with oat milk, please? No sugar. Actually, can you add one pump of vanilla? Thanks a lot. Oh, and can I get a sleeve for that? It's going to be a hot one today.",
  },
  {
    id: "dl_02",
    title: "Meeting a Neighbor",
    category: "Daily Life",
    icon: "🏘️",
    text: "Hey there! I think we just moved in next door to you. I'm Alex. It's great to finally meet you. Have you lived here long? The neighborhood seems really quiet and friendly. We love it already.",
  },
  {
    id: "dl_03",
    title: "At the Laundromat",
    category: "Daily Life",
    icon: "👕",
    text: "Excuse me, do you know if this machine takes quarters or a card? Mine seems to be stuck. I put in four dollars and it just beeped and stopped. I've got a big load of darks that really need to go in.",
  },
  {
    id: "dl_04",
    title: "Asking for Directions",
    category: "Daily Life",
    icon: "🗺️",
    text: "Hey, sorry to bother you. Do you know how to get to the post office from here? I've been walking around for twenty minutes. Is it past the library or before it? Thank you so much, I really appreciate it.",
  },
  {
    id: "dl_05",
    title: "At the Gym",
    category: "Daily Life",
    icon: "💪",
    text: "Hey, are you done with that bench? I just need it for like ten minutes. I'll totally spot you if you want to do one more set first. No rush at all. I'm going to grab some water real quick.",
  },
  {
    id: "dl_06",
    title: "Returning a Package",
    category: "Daily Life",
    icon: "📦",
    text: "Hi, I need to return this. I ordered it online but the size is completely wrong. I have the original receipt right here. Do I need to fill out a form, or can you just process it directly? I'd prefer store credit if that's okay.",
  },

  // Restaurant
  {
    id: "rs_01",
    title: "Making a Reservation",
    category: "Restaurant",
    icon: "🍽️",
    text: "Hello, I'd like to make a reservation for Saturday evening, around seven o'clock. It'll be for four people. The name is Johnson. Do you have anything available near the window? We're celebrating a birthday.",
  },
  {
    id: "rs_02",
    title: "Ordering Food",
    category: "Restaurant",
    icon: "🥗",
    text: "I'll have the grilled salmon, please, medium. Can I swap the fries for the side salad? And dressing on the side. Oh, and my friend has a nut allergy — is the sauce on the chicken completely nut-free? Great, thanks.",
  },
  {
    id: "rs_03",
    title: "Complaining Politely",
    category: "Restaurant",
    icon: "😟",
    text: "Hi, sorry to flag this but my steak came out well-done and I ordered medium-rare. I don't want to make a big deal of it, but would it be possible to get another one? I'm really not in a rush at all.",
  },
  {
    id: "rs_04",
    title: "Splitting the Check",
    category: "Restaurant",
    icon: "💳",
    text: "Could we split the check, please? There are four of us. Actually, can you just put sixty dollars on this card and put the rest on mine? Oh, and does the tip go on before or after the split? Thank you.",
  },
  {
    id: "rs_05",
    title: "Fast Food Drive-Through",
    category: "Restaurant",
    icon: "🍔",
    text: "Yeah, can I get a number two combo, large size, with a Coke? And can you add extra pickles on the burger? Oh, and two apple pies, please. That's it. Wait — can I also get ketchup packets? Like, a lot of them.",
  },
  {
    id: "rs_06",
    title: "At the Bar",
    category: "Restaurant",
    icon: "🍺",
    text: "What do you have on draft? I'm not a huge fan of IPAs — something a little lighter? Yeah, that wheat beer sounds perfect. Can I also get a glass of water? And can I start a tab? I'll just leave my card here.",
  },

  // Medical
  {
    id: "md_01",
    title: "Booking a Doctor",
    category: "Medical",
    icon: "🏥",
    text: "Hi, I need to schedule an appointment with Dr. Miller. I've been having a sharp pain on my right side for about three days. Is there any availability this week? I can come in any morning before noon. I am a current patient.",
  },
  {
    id: "md_02",
    title: "Describing Symptoms",
    category: "Medical",
    icon: "🤒",
    text: "I've had a fever since Sunday, around a hundred and one. I also have a really bad headache and my throat is incredibly sore. I don't have a cough though. My energy is just completely gone. I haven't been able to eat much at all.",
  },
  {
    id: "md_03",
    title: "At the Pharmacy",
    category: "Medical",
    icon: "💊",
    text: "Hi, I'm picking up a prescription for Sarah Chen. Date of birth is March 12th, 1990. Is it ready? Also, my doctor mentioned I might need an over-the-counter antihistamine. Can you recommend something that won't make me drowsy?",
  },
  {
    id: "md_04",
    title: "Emergency Room Check-In",
    category: "Medical",
    icon: "🚑",
    text: "I need help — my father fell down the stairs and he can't put weight on his leg. He's seventy-two years old. We think it might be broken. He's in a lot of pain right now. Can someone please come and help us right away?",
  },
  {
    id: "md_05",
    title: "Insurance Questions",
    category: "Medical",
    icon: "📋",
    text: "Hi, I'm calling about my claim from last month. The reference number is 4-5-7-8-8-2. I got a letter saying it was denied, but my doctor said this procedure is covered under my plan. Can you help me understand what happened here?",
  },
  {
    id: "md_06",
    title: "Dental Appointment",
    category: "Medical",
    icon: "🦷",
    text: "I have a toothache that's been going on for about a week. It's on the upper left side and it really hurts when I drink something cold. I had a filling there a few years ago. Is it possible it came loose? When can you see me?",
  },

  // Transportation
  {
    id: "tr_01",
    title: "Hailing a Cab",
    category: "Transportation",
    icon: "🚕",
    text: "Can you take me to 420 West 42nd Street, please? And if you could take the highway, that'd be great — I'm running a little late for a meeting. I have a suitcase in the back, just so you know. Do you take card?",
  },
  {
    id: "tr_02",
    title: "Buying a Bus Ticket",
    category: "Transportation",
    icon: "🚌",
    text: "One ticket to Philadelphia, please. The earliest bus on Friday morning. Is the seven-fifteen still available? Does it have WiFi on board? And can I bring a carry-on bag? What's the luggage policy for underneath the bus?",
  },
  {
    id: "tr_03",
    title: "Car Rental Desk",
    category: "Transportation",
    icon: "🚗",
    text: "Hi, I have a reservation under the name Martinez. I'd like the compact, please. Actually, is there an upgrade available for not too much more? I'll need the GPS and I'd like to add the insurance coverage too, just to be safe.",
  },
  {
    id: "tr_04",
    title: "Airport Security",
    category: "Transportation",
    icon: "✈️",
    text: "Sorry, do I need to take off my belt too? And my laptop — should that go in a separate bin? I have a water bottle in here, can I drink it now or should I throw it out? Is PreCheck on this lane? I think I have it.",
  },
  {
    id: "tr_05",
    title: "Subway Navigation",
    category: "Transportation",
    icon: "🚇",
    text: "Excuse me, which train do I take to get to Brooklyn Bridge? Do I need to transfer? I think I need the green line but I'm not totally sure. Is this the uptown or downtown platform? I always get turned around down here.",
  },
  {
    id: "tr_06",
    title: "Gas Station",
    category: "Transportation",
    icon: "⛽",
    text: "Thirty dollars on pump seven, please. Actually, can you make it forty? I need to get to Boston tonight. And do you sell tire pressure gauges? My low pressure light came on and I want to check all four tires before I hit the highway.",
  },

  // Shopping
  {
    id: "sh_01",
    title: "At the Grocery Store",
    category: "Shopping",
    icon: "🛒",
    text: "Excuse me, where would I find the tahini? Is it with the international foods or over by the nut butters? And do you carry almond flour? My daughter has a gluten sensitivity so we use it all the time. What aisle is the baking section?",
  },
  {
    id: "sh_02",
    title: "Clothing Store",
    category: "Shopping",
    icon: "👗",
    text: "Hi, do you have this jacket in a medium? I only see a small and a large on the rack. Also, is this on sale? The sign outside said thirty percent off select items. Can you check if my size is in the back? I'll wait right here.",
  },
  {
    id: "sh_03",
    title: "Electronics Store",
    category: "Shopping",
    icon: "💻",
    text: "I'm looking for a laptop for my college student. Budget is around a thousand dollars. She'll be doing a lot of writing and some light photo editing, no gaming. What would you recommend? And does it come with Microsoft Office or do I need to buy that?",
  },
  {
    id: "sh_04",
    title: "Farmers Market",
    category: "Shopping",
    icon: "🍓",
    text: "How much are the strawberries? Are they local? These tomatoes look incredible — are they heirloom? Can I get two pounds of those? And what's this green herb right here? Is it tarragon? I've never cooked with it but I want to try.",
  },
  {
    id: "sh_05",
    title: "Hardware Store",
    category: "Shopping",
    icon: "🔨",
    text: "I'm trying to fix a leaky faucet. I think I need a new washer but I'm not totally sure. I took a photo of it on my phone — can you take a look and tell me what size I need? And do you have someone who can give me a quick how-to?",
  },
  {
    id: "sh_06",
    title: "Price Negotiation",
    category: "Shopping",
    icon: "🤝",
    text: "I really love this couch but it's a little outside my budget. Is there any flexibility on the price? I'm paying cash today and I'm ready to take it right now. What's the best you can do? Even ten percent off would really help me out.",
  },

  // Work
  {
    id: "wk_01",
    title: "Job Interview",
    category: "Work",
    icon: "💼",
    text: "I've spent the last five years leading product teams at a mid-size tech company. My biggest strength is translating complex data into clear decisions. I'm looking for a role where I can drive more strategic impact. This position really speaks to that.",
  },
  {
    id: "wk_02",
    title: "Team Meeting",
    category: "Work",
    icon: "📊",
    text: "So, looking at the data from last quarter, I think we need to shift our approach. The current strategy is generating traffic but conversion is low. My proposal is to focus on the top three use cases and cut the rest. Can we get alignment on that?",
  },
  {
    id: "wk_03",
    title: "Asking for a Raise",
    category: "Work",
    icon: "💰",
    text: "I wanted to talk to you about my compensation. Over the last year I've taken on the analytics project, led three product launches, and mentored two new hires. I feel my contributions have grown significantly and I'd like to revisit my salary.",
  },
  {
    id: "wk_04",
    title: "Client Call",
    category: "Work",
    icon: "📞",
    text: "Thank you for joining today. I want to walk you through the progress we've made since last month. We've resolved the integration issue and the new dashboard is live. Next steps are testing and your team's sign-off by end of week. Sound good?",
  },
  {
    id: "wk_05",
    title: "Calling in Sick",
    category: "Work",
    icon: "🤧",
    text: "Hey, it's Marcus. I'm not going to make it in today — I came down with something overnight and I'm running a fever. I've already moved my nine o'clock to Thursday. I'll be checking email periodically in case anything urgent comes up.",
  },
  {
    id: "wk_06",
    title: "Networking Event",
    category: "Work",
    icon: "🤝",
    text: "Hi! I'm Jamie — I work in UX at a fintech startup downtown. We just launched our Series A. What do you do? Oh, that's fascinating. We're actually looking at some of those problems too. Can I grab your card? I'd love to continue this conversation.",
  },

  // Emergency
  {
    id: "em_01",
    title: "Calling 911",
    category: "Emergency",
    icon: "🚨",
    text: "Yes, I need an ambulance right away. My address is 1847 Maple Drive. My father collapsed and he's unconscious. He's breathing but I can't wake him up. He's sixty-eight. Please hurry. I'll stay on the line. Should I do anything right now?",
  },
  {
    id: "em_02",
    title: "Car Accident",
    category: "Emergency",
    icon: "🚧",
    text: "Hi, I was just in an accident on Route 9 near exit 14. Nobody is seriously hurt but two cars are involved and we're blocking a lane. The other driver seems okay but shaken. Can you send someone? We've moved to the shoulder. I'll stay here.",
  },
  {
    id: "em_03",
    title: "Lost Wallet",
    category: "Emergency",
    icon: "👛",
    text: "I need to report a lost wallet. I think I left it at the coffee shop on Main Street around ten this morning. It has my ID, two credit cards, and some cash. Have you found anything? The wallet itself is brown leather with a blue stitching on the side.",
  },
  {
    id: "em_04",
    title: "Reporting a Break-In",
    category: "Emergency",
    icon: "🔓",
    text: "I came home and my front door is open and the lock is broken. I think someone broke in while I was at work. I haven't gone inside yet. Can you send an officer? I'm standing outside right now. My address is 229 Birchwood Avenue. Please hurry.",
  },
  {
    id: "em_05",
    title: "Power Outage",
    category: "Emergency",
    icon: "⚡",
    text: "Hi, I'm calling to report that our whole block lost power about an hour ago. It started with a loud pop sound and then everything went out. Is there an outage in the area? My account number is 7-7-4-8-2-1. Do you have an estimated restore time?",
  },
  {
    id: "em_06",
    title: "Lost Child",
    category: "Emergency",
    icon: "👶",
    text: "Please help — I can't find my daughter. She's six years old with curly brown hair, wearing a red jacket and jeans. I last saw her by the fountain about ten minutes ago. Her name is Emma. Can you make an announcement over the loudspeaker please?",
  },

  // Social
  {
    id: "so_01",
    title: "Party Introduction",
    category: "Social",
    icon: "🎉",
    text: "Hey! Are you a friend of Tyler's? I'm Priya. I work with him at the agency. This is such a great apartment, right? Have you tried the guacamole? It's incredible. So what do you do? Are you in advertising too, or something totally different?",
  },
  {
    id: "so_02",
    title: "Declining an Invitation",
    category: "Social",
    icon: "🙏",
    text: "Hey, I really appreciate the invite — I'm so sad I'm going to miss it. I already have plans that night that I can't move. Can we do something the following weekend? I really want to catch up properly. Let me know what works for you.",
  },
  {
    id: "so_03",
    title: "Giving a Compliment",
    category: "Social",
    icon: "⭐",
    text: "I just wanted to say — that presentation you gave today was genuinely impressive. The way you handled those tough questions from the board was really calm and smart. I've been doing this for ten years and I still learned something from the way you framed that argument.",
  },
  {
    id: "so_04",
    title: "Resolving a Conflict",
    category: "Social",
    icon: "🕊️",
    text: "I want to talk about what happened last week. I think there was a misunderstanding. I wasn't trying to dismiss your idea — I just got excited and jumped ahead. I should have listened better. I'm sorry. Can we start fresh? Your perspective actually matters a lot to me.",
  },
  {
    id: "so_05",
    title: "Small Talk",
    category: "Social",
    icon: "💬",
    text: "Can you believe this weather? It was literally eighty degrees yesterday and now I'm wearing a coat. Have you lived here long? Yeah, it's always like this in the fall. So, are you waiting for the same elevator? What floor are you on?",
  },
  {
    id: "so_06",
    title: "First Date",
    category: "Social",
    icon: "💕",
    text: "This place is great — thanks for picking it. So tell me more about the photography thing. How long have you been doing it? Do you just do it on weekends or are you trying to do it professionally? The photos you posted were honestly stunning.",
  },

  // Travel
  {
    id: "tv_01",
    title: "Hotel Check-In",
    category: "Travel",
    icon: "🏨",
    text: "Hi, checking in. The reservation is under Kim, first name David. We have a king room for three nights. Is it possible to get a high floor? Oh, and do you have a room with a city view? We're celebrating our anniversary. Is breakfast included?",
  },
  {
    id: "tv_02",
    title: "At Customs",
    category: "Travel",
    icon: "🛃",
    text: "I'm here on vacation, staying for ten days. I'm at the Marriott downtown. I work as a software engineer. No, I have nothing to declare. I do have some food — just some snacks from home, cookies. Do those count? I'll throw them away if needed.",
  },
  {
    id: "tv_03",
    title: "Lost Luggage",
    category: "Travel",
    icon: "🧳",
    text: "My bag didn't come through on flight 447 from London. I've been waiting forty minutes and the carousel is empty. Here's my baggage claim ticket. It's a large black rolling suitcase with a green ribbon tied to the handle. I need it tonight — I have a meeting tomorrow morning.",
  },
  {
    id: "tv_04",
    title: "Tourist Information",
    category: "Travel",
    icon: "🗽",
    text: "Hi, we just got into town today. What are the top things to do within walking distance? We have two days. We love art and local food — not so interested in chain restaurants. Is there a museum nearby? And what neighborhoods are best for dinner?",
  },
  {
    id: "tv_05",
    title: "Currency Exchange",
    category: "Travel",
    icon: "💱",
    text: "Hi, I'd like to exchange three hundred US dollars to euros, please. What's the rate today? Is there a commission fee? And is it better to exchange here or at the airport? I've heard airport rates can be really bad. I also need some small bills for taxis.",
  },
  {
    id: "tv_06",
    title: "Booking a Tour",
    category: "Travel",
    icon: "🗺️",
    text: "I'd like to book the city highlights tour for tomorrow morning. How many people can join? Is it a walking tour or do we use a bus? We have a child who's seven — is that okay? What time does it end? We have a lunch reservation at one.",
  },

  // Phone Calls
  {
    id: "ph_01",
    title: "Calling Customer Service",
    category: "Phone Calls",
    icon: "📱",
    text: "Hi, I'm calling because I was charged twice for the same order last Thursday. My order number is 8-8-4-2-1-7. I've already emailed twice with no response. I'd like a refund on the duplicate charge today if possible. Can you pull up my account?",
  },
  {
    id: "ph_02",
    title: "Leaving a Voicemail",
    category: "Phone Calls",
    icon: "📟",
    text: "Hi Dr. Patel, this is James Walker calling. I'm a patient of yours — date of birth, June 3rd, 1985. I'm calling because I need a refill on my blood pressure medication. I have about a week left. My pharmacy is the CVS on Fifth Avenue. Thanks so much.",
  },
  {
    id: "ph_03",
    title: "Job Application Follow-Up",
    category: "Phone Calls",
    icon: "📨",
    text: "Hello, my name is Natalie Brooks. I submitted an application for the marketing coordinator position about two weeks ago. I just wanted to follow up and express my continued interest in the role. Is there any update on the timeline for next steps? I'm very excited about this opportunity.",
  },
  {
    id: "ph_04",
    title: "Scheduling a Delivery",
    category: "Phone Calls",
    icon: "📬",
    text: "Hi, I got a missed delivery notice in my mailbox. My tracking number is 1-Z-8-8-4-2-A-1-7. I need to reschedule. Can you deliver it Friday after five? I'll be home all evening. Or can I pick it up at the facility? What are your hours on weekends?",
  },
  {
    id: "ph_05",
    title: "Bank Customer Service",
    category: "Phone Calls",
    icon: "🏦",
    text: "Yes, I'm calling about a transaction I don't recognize. It's for $147 from a company called Zento LLC, posted on the fourteenth. I've never heard of them and I did not authorize this. I'd like to dispute the charge and report my card as potentially compromised.",
  },
  {
    id: "ph_06",
    title: "Making a Complaint",
    category: "Phone Calls",
    icon: "😤",
    text: "I've been a customer for six years and this is the third time this month my service has gone out. Each time I call, I wait forty minutes and get told a technician will come but nobody shows. I want this escalated to a supervisor today. This is unacceptable.",
  },
];

export const CATEGORIES: ScenarioCategory[] = [
  "Daily Life",
  "Restaurant",
  "Medical",
  "Transportation",
  "Shopping",
  "Work",
  "Emergency",
  "Social",
  "Travel",
  "Phone Calls",
];

export const CATEGORY_ICONS: Record<ScenarioCategory, string> = {
  "Daily Life": "☀️",
  Restaurant: "🍽️",
  Medical: "🏥",
  Transportation: "🚗",
  Shopping: "🛒",
  Work: "💼",
  Emergency: "🚨",
  Social: "🎉",
  Travel: "✈️",
  "Phone Calls": "📱",
};

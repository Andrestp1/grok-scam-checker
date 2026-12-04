export interface Example {
  id: string;
  title: string;
  tag: string;
  text: string;
}

export const EXAMPLES: Example[] = [
  {
    id: "x-money",
    title: "Fake X Money support",
    tag: "Impersonation",
    text: `Hello, this is the X Money Payments Support Team. We detected suspicious activity on your account and it has been temporarily restricted. To restore access within 24 hours, verify your identity here: https://x-money-support.help/verify and reply with the 6-digit security code we just texted you. Failure to respond will result in your funds being frozen permanently. Do not share this message with anyone.`,
  },
  {
    id: "pig-butchering",
    title: "Wrong number, then investing",
    tag: "Pig butchering",
    text: `Hi Andy, sorry, I think I texted the wrong number 😅 You seem really kind though. I'm Emily, I work in finance in Singapore. My uncle taught me a crypto trading method with guaranteed daily returns, I made 38% last month. I can't do video calls right now because of work but let's chat on WhatsApp. I can show you how to start with just $500 on our private platform, it's completely risk-free.`,
  },
  {
    id: "mule",
    title: "Easy payment-processing job",
    tag: "Money mule",
    text: `We found your profile and think you'd be a great fit for a remote Payment Processing Assistant role. No experience needed, earn $400 per day working 2 hours. Duties: receive payments from our clients into your own bank account, keep 10% as your commission, and forward the rest to our partner via Zelle or crypto. Message us on Telegram @globalpay_hr to start today.`,
  },
  {
    id: "overpayment",
    title: "Buyer overpaid you",
    tag: "Overpayment",
    text: `Hi! I'm interested in your listing. I'll take it. I just sent the payment, but I accidentally sent $2,400 instead of $1,400. Can you please send back the extra $1,000 to my shipping agent via Zelle so he can pick the item up today? The payment is pending until you refund the difference. Thank you so much!`,
  },
  {
    id: "package",
    title: "Missed package text",
    tag: "Phishing link",
    text: `USPS: Your package could not be delivered due to an incomplete address. Update your details and pay a $1.99 redelivery fee within 12 hours or it will be returned: https://usps-redelivery-track.top/pay`,
  },
  {
    id: "legit",
    title: "A normal message",
    tag: "Looks OK",
    text: `Hey! Are we still on for coffee on Saturday at 10? I'll grab the table by the window at the place on 5th. Let me know if you need to move it, no stress.`,
  },
];

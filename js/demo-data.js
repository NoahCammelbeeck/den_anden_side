// ===== Eksempeldata =====
// Bruges KUN, når Supabase ikke er sat op i js/config.js.
// Når databasen kører, hentes events og markedsdage derfra i stedet.

window.DAS_DEMO_EVENTS = [
  // Info fra Den Anden Sides eventliste på Resident Advisor (ra.co), nov. 2026.
  // Beskrivelserne er korte sammenfatninger – ret dem frit.
  // Felter: title, date (ÅÅÅÅ-MM-DD), startTime, endTime, lineup, description,
  // city, venue, poster, price (null = TBA), oldPrice, ticketUrl.
  {
    id: 'demo-1',
    title: "One Dragon Service with CEM & DJ TOOL",
    date: '2026-11-27', startTime: '23:59', endTime: null,
    lineup: ["CEM", "DJ TOOL"],
    description: "One Dragon Service is DJ TOOL's intimate club night about storytelling through sound. This time DJ TOOL is joined by CEM from Berlin's Herrensauna.",
    city: 'Copenhagen', venue: "Den anden side",
    poster: 'assets/events/one-dragon-service.jpg',
    price: null, oldPrice: null,
    ticketUrl: "",
  },
  {
    id: 'demo-2',
    title: "Søstre i Trance - Soup of the Night",
    date: '2026-11-28', startTime: '23:59', endTime: null,
    lineup: ["Filen", "Signe Alarcón", "Asta Fugazi", "My Gander"],
    description: "Søstre i Trance serves another Soup of the Night: forest trance and dark goa with local live acts and back-to-backs all night.",
    city: 'Copenhagen', venue: "Den anden side",
    poster: 'assets/events/sostre-i-trance.jpg',
    price: null, oldPrice: null,
    ticketUrl: "",
  },
  {
    id: 'demo-3',
    title: "BAUGRUPPE90 x Lisa Korver & MORE",
    date: '2026-12-04', startTime: '23:30', endTime: null,
    lineup: ["BAUGRUPPE90", "Lisa Korver", "SUE SIX"],
    description: "Escapism presents BAUGRUPPE90 (extended set) featuring Lisa Korver and Shaan. Room two is hosted by MWAH with DJ Følsom b2b Sue Six b2b SNU all night.",
    city: 'Copenhagen', venue: "Den anden side",
    poster: 'assets/events/baugruppe90.jpg',
    price: null, oldPrice: null,
    ticketUrl: "",
  },
  {
    id: 'demo-4',
    title: "Group Therapy presents: The WAD Gala",
    date: '2026-12-05', startTime: '20:00', endTime: "09:00",
    lineup: ["Midland", "Shanti Celeste", "Britney Speed", "Cockwhore & Macho", "Frederik Tollund", "Khôra", "Lucky Lube", "Selma", "steamboi"],
    description: "The WAD Gala show opens the night at 20:00, hosted by Proxy and Kenneth Cockwhore. The party starts at 23:59 and runs until the bitter end. If you cannot afford entry, write to grouptherapy.cph@gmail.com before Friday 4 December at 20:00.",
    city: 'Copenhagen', venue: "Den anden side",
    poster: 'assets/events/wad-gala.jpg',
    price: 190, oldPrice: null,
    ticketUrl: "https://ra.co/events/2579342",
  },
  {
    id: 'demo-5',
    title: "Order of Magnitude: V.A.L.I.S Records",
    date: '2026-12-11', startTime: '23:59', endTime: "08:00",
    lineup: ["Professor Trelawney", "Scano", "Lund&Rønde", "Lasse Vind"],
    description: "Order of Magnitude and V.A.L.I.S Records present a night of groovy, nighttime psytrance with Professor Trelawney (producer set) and Scano (live), supported by label founders Lund&Rønde and Lasse Vind.",
    city: 'Copenhagen', venue: "Den anden side",
    poster: 'assets/events/order-of-the-magnitude.jpg',
    price: null, oldPrice: null,
    ticketUrl: "https://ra.co/events/2588901",
  },
  {
    id: 'demo-6',
    title: "Whipped #7 with Matrixxman",
    date: '2026-12-12', startTime: '23:59', endTime: null,
    lineup: ["Matrixxman", "Pamela Svart", "zamara", "Ctrls"],
    description: "Whipped returns for its seventh edition with Matrixxman, supported by Pamela Svart, zamara and Ctrls.",
    city: 'Copenhagen', venue: "Den anden side",
    poster: 'assets/events/whipped-7.jpg',
    price: null, oldPrice: null,
    ticketUrl: "",
  },
  {
    id: 'demo-7',
    title: "Postyr and Friends: Ponygirl",
    date: '2026-12-18', startTime: '23:59', endTime: "08:00",
    lineup: ["Ponygirl", "Milo Makua", "Tino", "Miss Puppy", "PAVI", "Disk jockey samson"],
    description: "For the first time, Postyr hosts a full club takeover with lineups on both floors: techno and hypnotic techno to see out the year around the winter solstice.",
    city: 'Copenhagen', venue: "Den anden side",
    poster: 'assets/events/postyr.jpg',
    price: null, oldPrice: null,
    ticketUrl: "https://ra.co/events/2590840",
  },
  {
    id: 'demo-8',
    title: "Club 27 Silvester: A 25 hour New Year Celebration",
    date: '2026-12-31', startTime: '23:00', endTime: null,
    lineup: [],
    description: "A 25-hour New Year session together with Pumpehuset: 19 DJs across 4 floors and 2 venues. DAS opens at 23:00 on New Year’s Eve for 12 hours, then the party moves to all three rooms of Pumpehuset.",
    city: 'Copenhagen', venue: "Den anden side & Pumpehuset",
    poster: 'assets/events/club-27-silvester.jpg',
    price: null, oldPrice: null,
    ticketUrl: "https://ra.co/events/2584063",
  },
];

window.DAS_DEMO_MARKETS = [
  {
    id: 'demo-market',
    title: 'Clubbemarked',
    date: '2026-12-13',
    startTime: '12:00',
    endTime: '17:00',
    description:
      'A market in the club outside normal opening hours – sell anything from clothes, records and art to ' +
      'services like flash tattoos or repairs. Sellers handle their own payments and bring their own ' +
      'hangers and display furniture. Questions: denise@denandenside.com',
    venue: 'Den anden side',
    poster: '',
    price: 150,              // EKSEMPEL-pris pr. bod (står ikke på den nuværende side)
    oldPrice: null,
    stallsLeft: 20,
  },
];

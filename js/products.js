// ===== Produkter til shoppen =====
// Bruges af både darkshop (skjult i mørket) og lightshop (grid).
//
// price / oldPrice: i kroner. null = vises som "TBA" (pris ikke sat endnu)
// colors: farvevarianter { name, hex } – vises som firkanter og i "Choose Color"
// sizes:  størrelser til "Choose Size" (tom liste = intet størrelsesvalg)
// description: tekst på produktets singleview
// dark:   placering i darkshop i designets koordinater (1512px bred side).
//         x/y/w/h er taget direkte fra Figma – ret dem, hvis du flytter noget.

window.DAS_PRODUCTS = [
  {
    id: 'owh',
    name: 'DAS - CUTE Oversized Washed Hoodie',
    description: 'Acid-washed hoodie in an oversized cut with dropped shoulders and no pocket for a lighter fit. Silkscreen print on front and back with Den Anden Side logo elements. 100% cotton terry, 300 gsm.',
    sizes: ['S', 'M', 'L', 'XL'],
    image: 'assets/shop/owh.webp',
    price: 400, oldPrice: null,               // denandenside.com: 400 DKK (designet viste 300 / før 400)
    colors: [{ name: 'White', hex: '#FFFFFF' }],
    soldOut: false,
    dark: { x: 151, y: 1247, w: 317, h: 435 },
  },
  {
    id: 'ffan',
    name: 'DAS - Fan',                       // TODO: rigtigt navn
    description: '',                     // TODO: beskrivelse
    sizes: [],
    image: 'assets/shop/ffan.webp',
    price: null, oldPrice: null,             // TODO: pris
    colors: [],
    soldOut: false,
    dark: { x: 581.5, y: 1498.5, w: 285, h: 247 },
  },
  {
    id: 'free',
    name: 'DAS - Free Palestine T-Shirt',    // TODO: rigtigt navn
    description: '',                     // TODO: beskrivelse
    sizes: ['S', 'M', 'L', 'XL'],
    image: 'assets/shop/free.webp',
    price: null, oldPrice: null,             // TODO: pris
    colors: [],
    soldOut: false,
    dark: { x: 1028.8, y: 1137, w: 278, h: 381.65 },
  },
  {
    id: 'door',
    name: 'DAS - Door Mat',
    description: 'Industrial door mat with Den Anden Side logo print. 74 × 45 cm.',
    sizes: [],
    image: 'assets/shop/door.webp',
    price: 175, oldPrice: null,
    colors: [],
    soldOut: false,
    dark: { x: 396, y: 1860, w: 284, h: 284 },
  },
  {
    id: 'loong',
    name: 'DAS - Longsleeve',                // TODO: rigtigt navn
    description: '',                     // TODO: beskrivelse
    sizes: ['S', 'M', 'L', 'XL'],
    image: 'assets/shop/loong.webp',
    price: null, oldPrice: null,             // TODO: pris
    colors: [],
    soldOut: false,
    dark: { x: 969.5, y: 1750, w: 284, h: 390 },
  },
  {
    id: 'tote',
    name: 'DAS - CUTE Shopper',
    description: 'Get 50 kr off the CUTE Shopper when you buy it together with any other item.',   // TODO: beskrivelse af selve tasken
    sizes: [],
    image: 'assets/shop/tote.webp',
    price: 100, oldPrice: 150,
    colors: [{ name: 'Grey blue', hex: '#A9BCCB' }, { name: 'Pink', hex: '#C7A4C4' }, { name: 'Black', hex: '#000000' }, { name: 'Lilac', hex: '#9D8FC2' }],
    soldOut: false,
    dark: { x: 634, y: 2246.5, w: 284, h: 391 },
  },
  {
    id: 'cts',
    name: 'DAS - CUTE T-Shirt',
    description: "A classic, round neck, short sleeved T-shirt in a regular fit. The silkscreen print on the front, back features signature Den Anden Side 'CUTE' stamp graphic and Den Anden Side logo. 100% ring-spun cotton, 203 gsm.",
    sizes: ['S', 'M', 'L', 'XL'],
    image: 'assets/shop/cts.webp',
    price: 250, oldPrice: null,               // denandenside.com: 250 DKK (designet viste 150 / før 250)
    colors: [{ name: 'Grey blue', hex: '#A9BCCB' }, { name: 'Pink', hex: '#C7A4C4' }, { name: 'Black', hex: '#000000' }, { name: 'Lilac', hex: '#9D8FC2' }],
    soldOut: true,
    dark: { x: 1031, y: 2411, w: 285, h: 391.227 },
  },
  {
    id: 'cho',
    name: 'DAS - Hoodie',                    // TODO: rigtigt navn
    description: '',                     // TODO: beskrivelse
    sizes: ['S', 'M', 'L', 'XL'],
    image: 'assets/shop/cho.webp',
    price: null, oldPrice: null,             // TODO: pris
    colors: [],
    soldOut: false,
    dark: { x: 223, y: 2654.5, w: 284, h: 390 },
  },
  {
    id: 'cts2',
    name: 'DAS - CUTE T-Shirt 2',            // TODO: rigtigt navn
    description: "A classic, round neck, short sleeved T-shirt in a regular fit. The silkscreen print on the front, back features signature Den Anden Side 'CUTE' stamp graphic and Den Anden Side logo.",
    sizes: ['S', 'M', 'L', 'XL'],
    image: 'assets/shop/cts2.webp',
    price: null, oldPrice: null,             // TODO: pris
    colors: [],
    soldOut: false,
    dark: { x: 725, y: 2791, w: 285, h: 391 },
  },
];

// Rabatkoder gemt i mørket
window.DAS_DISCOUNTS = [
  { id: 'disc10', percent: 10, dark: { x: 595.5, y: 1227.5, w: 222, h: 70 } },
  { id: 'disc5',  percent: 5,  dark: { x: 243.5, y: 2291.5, w: 222, h: 70 } },
];

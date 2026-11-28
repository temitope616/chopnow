/**
 * Demo data for development and demos. Every restaurant here is fictional,
 * flagged `isDemo`, and shown with a "Demo restaurant" badge. Prices are
 * illustrative Lagos prices in naira. No reviews, ratings or orders are seeded.
 */
import type { OpeningHours } from "../src/db/schema";

export const naira = (n: number) => Math.round(n * 100);

export const zones = [
  { name: "Mainland Central", areas: ["Yaba", "Surulere", "Ebute Metta", "Mushin"] },
  { name: "Mainland North", areas: ["Ikeja", "Maryland", "Gbagada", "Ogba"] },
  { name: "Island", areas: ["Victoria Island", "Ikoyi", "Lagos Island"] },
  { name: "Lekki–Ajah", areas: ["Lekki", "Ajah", "Sangotedo", "Chevron"] },
  { name: "Festac–Ojo", areas: ["Festac", "Ojo", "Amuwo Odofin", "Satellite Town"] },
] as const;

/** Sample fee matrix in naira: same zone cheapest, far zones dearer. Admins edit this. */
export const rateMatrix: number[][] = [
  [800, 1200, 1500, 2200, 1800],
  [1200, 800, 1800, 2500, 2000],
  [1500, 1800, 800, 1200, 2200],
  [2200, 2500, 1200, 800, 2800],
  [1800, 2000, 2200, 2800, 800],
];

export const foodCategories = [
  { name: "Rice and Pasta", slug: "rice-and-pasta" },
  { name: "Swallow and Soups", slug: "swallow-and-soups" },
  { name: "Grills and BBQ", slug: "grills-and-bbq" },
  { name: "Fast Food", slug: "fast-food" },
  { name: "Snacks", slug: "snacks" },
  { name: "Breakfast", slug: "breakfast" },
  { name: "Drinks", slug: "drinks" },
  { name: "Local Delicacies", slug: "local-delicacies" },
] as const;

type CategorySlug = (typeof foodCategories)[number]["slug"];
type Option = { group: string; name: string; price: number; required?: boolean; max?: number };
type Item = {
  name: string;
  description: string;
  price: number;
  category: CategorySlug;
  portion?: string;
  options?: Option[];
};
type Restaurant = {
  slug: string;
  name: string;
  description: string;
  area: string;
  street: string;
  zone: (typeof zones)[number]["name"];
  cuisine: string[];
  prepTimeMin: number;
  hours: OpeningHours;
  sections: { name: string; items: Item[] }[];
};

const everyDay = (open: string, close: string): OpeningHours =>
  Object.fromEntries(["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((d) => [d, { open, close }]));

const protein: Option[] = [
  { group: "Protein", name: "Fried chicken", price: 0, required: true },
  { group: "Protein", name: "Peppered turkey", price: 1500, required: true },
  { group: "Protein", name: "Fried fish", price: 1000, required: true },
];
const extras: Option[] = [
  { group: "Extras", name: "Fried plantain (dodo)", price: 800, max: 3 },
  { group: "Extras", name: "Coleslaw", price: 500, max: 3 },
  { group: "Extras", name: "Moi moi", price: 1200, max: 3 },
];
const swallow: Option[] = [
  { group: "Swallow", name: "Pounded yam", price: 0, required: true },
  { group: "Swallow", name: "Eba", price: 0, required: true },
  { group: "Swallow", name: "Amala", price: 0, required: true },
  { group: "Swallow", name: "Semo", price: 0, required: true },
];

export const restaurants: Restaurant[] = [
  {
    slug: "ata-rodo-kitchen",
    name: "Ata Rodo Kitchen",
    description: "Smoky party jollof, ofada with ayamase and everyday rice dishes cooked over firewood.",
    area: "Surulere",
    street: "14 Adeniran Ogunsanya Street",
    zone: "Mainland Central",
    cuisine: ["Nigerian", "Rice dishes"],
    prepTimeMin: 25,
    hours: everyDay("09:00", "22:00"),
    sections: [
      {
        name: "Rice",
        items: [
          {
            name: "Jollof Rice",
            description: "Smoky party jollof cooked over firewood.",
            price: 4500,
            category: "rice-and-pasta",
            portion: "1 plate",
            options: [...protein, ...extras],
          },
          {
            name: "Fried Rice",
            description: "Nigerian fried rice with liver, prawns and mixed vegetables.",
            price: 4800,
            category: "rice-and-pasta",
            portion: "1 plate",
            options: [...protein, ...extras],
          },
          {
            name: "Ofada Rice and Ayamase",
            description: "Local ofada rice with green pepper ayamase sauce, assorted meat and egg.",
            price: 5500,
            category: "local-delicacies",
            portion: "1 wrap",
          },
          {
            name: "White Rice and Stew",
            description: "Steamed white rice with tomato and pepper stew.",
            price: 3800,
            category: "rice-and-pasta",
            options: [...protein, ...extras],
          },
          {
            name: "Coconut Rice",
            description: "Rice cooked in fresh coconut milk with smoked fish.",
            price: 5000,
            category: "rice-and-pasta",
            options: extras,
          },
          {
            name: "Native Rice",
            description: "Palm oil rice with dried fish, ponmo and scent leaf.",
            price: 4500,
            category: "local-delicacies",
          },
        ],
      },
    ],
  },
  {
    slug: "ewedu-and-co",
    name: "Ewedu & Co.",
    description: "Swallow and soups the way mama makes them: amala, pounded yam, egusi and more.",
    area: "Yaba",
    street: "22 Herbert Macaulay Way",
    zone: "Mainland Central",
    cuisine: ["Yoruba", "Swallow and soups"],
    prepTimeMin: 20,
    hours: everyDay("10:00", "21:00"),
    sections: [
      {
        name: "Swallow and soups",
        items: [
          {
            name: "Amala and Ewedu",
            description: "Soft amala with ewedu, gbegiri and buka stew.",
            price: 4000,
            category: "swallow-and-soups",
            portion: "2 wraps",
          },
          {
            name: "Pounded Yam and Egusi",
            description: "Freshly pounded yam with egusi soup and assorted meat.",
            price: 6000,
            category: "swallow-and-soups",
            portion: "2 wraps",
          },
          {
            name: "Eba and Vegetable Soup",
            description: "Eba with efo riro and assorted meat.",
            price: 4500,
            category: "swallow-and-soups",
            options: swallow,
          },
          {
            name: "Fufu and Ogbono",
            description: "Fufu with draw ogbono soup, stockfish and beef.",
            price: 5000,
            category: "swallow-and-soups",
            options: swallow,
          },
          {
            name: "Semo and Okra Soup",
            description: "Semo with fresh okra soup and seafood.",
            price: 5500,
            category: "swallow-and-soups",
            options: swallow,
          },
        ],
      },
    ],
  },
  {
    slug: "ember-grill-house",
    name: "Ember Grill House",
    description: "Suya, grilled chicken and fish, spiced with yaji and served with onions and pepper.",
    area: "Lekki",
    street: "5 Admiralty Way",
    zone: "Lekki–Ajah",
    cuisine: ["Grills", "Suya"],
    prepTimeMin: 30,
    hours: everyDay("16:00", "23:30"),
    sections: [
      {
        name: "Grills",
        items: [
          {
            name: "Beef Suya",
            description: "Thin-sliced beef with yaji spice, onions and tomatoes.",
            price: 3000,
            category: "grills-and-bbq",
            portion: "Per pack",
          },
          {
            name: "Chicken Suya",
            description: "Spiced chicken skewers, grilled over charcoal.",
            price: 3500,
            category: "grills-and-bbq",
            portion: "Per pack",
          },
          {
            name: "Grilled Chicken",
            description: "Quarter chicken, marinated and charcoal grilled.",
            price: 6500,
            category: "grills-and-bbq",
            options: extras,
          },
          {
            name: "Peppered Turkey",
            description: "Fried turkey wings tossed in pepper sauce.",
            price: 5500,
            category: "grills-and-bbq",
          },
          {
            name: "Grilled Fish",
            description: "Whole croaker fish, grilled with pepper sauce.",
            price: 12000,
            category: "grills-and-bbq",
            portion: "Whole fish",
          },
        ],
      },
    ],
  },
  {
    slug: "lagoon-bites",
    name: "Lagoon Bites",
    description: "Shawarma, burgers, pizza and fries for when you need something quick.",
    area: "Ikeja",
    street: "9 Allen Avenue",
    zone: "Mainland North",
    cuisine: ["Fast food"],
    prepTimeMin: 20,
    hours: everyDay("10:00", "23:00"),
    sections: [
      {
        name: "Fast food",
        items: [
          {
            name: "Chicken Shawarma",
            description: "Grilled chicken, cabbage and creamy sauce wrapped in pita.",
            price: 4000,
            category: "fast-food",
            options: [{ group: "Extras", name: "Extra sausage", price: 700, max: 2 }],
          },
          {
            name: "Beef Shawarma",
            description: "Spiced beef shawarma with sausage.",
            price: 4200,
            category: "fast-food",
          },
          {
            name: "Nigerian-style Burger",
            description: "Beef patty, fried egg, coleslaw and pepper mayo.",
            price: 5000,
            category: "fast-food",
          },
          {
            name: "Pepperoni Pizza",
            description: "Medium pizza with pepperoni and mozzarella.",
            price: 9500,
            category: "fast-food",
            portion: "Medium",
          },
          { name: "French Fries", description: "Crispy fries with ketchup.", price: 2000, category: "snacks" },
        ],
      },
    ],
  },
  {
    slug: "morning-akara-spot",
    name: "Morning Akara Spot",
    description: "Breakfast favourites: akara and pap, moi moi, yam and egg sauce.",
    area: "Festac",
    street: "2nd Avenue, 21 Road",
    zone: "Festac–Ojo",
    cuisine: ["Breakfast", "Nigerian"],
    prepTimeMin: 15,
    hours: everyDay("06:30", "13:00"),
    sections: [
      {
        name: "Breakfast",
        items: [
          {
            name: "Akara and Pap",
            description: "Hot bean fritters with smooth ogi (pap).",
            price: 2000,
            category: "breakfast",
          },
          {
            name: "Moi Moi",
            description: "Steamed bean pudding with egg and fish.",
            price: 1200,
            category: "breakfast",
          },
          {
            name: "Bread and Omelette",
            description: "Agege bread with a pepper and onion omelette.",
            price: 2200,
            category: "breakfast",
          },
          {
            name: "Yam and Egg Sauce",
            description: "Boiled yam with tomato egg sauce.",
            price: 3000,
            category: "breakfast",
          },
        ],
      },
    ],
  },
  {
    slug: "zobo-and-chapman-bar",
    name: "Zobo & Chapman Bar",
    description: "Chilled zobo, Chapman, fresh juice and drinks to go with your meal.",
    area: "Victoria Island",
    street: "18 Adeola Odeku Street",
    zone: "Island",
    cuisine: ["Drinks"],
    prepTimeMin: 10,
    hours: everyDay("09:00", "22:00"),
    sections: [
      {
        name: "Drinks",
        items: [
          {
            name: "Zobo",
            description: "Hibiscus drink with ginger and pineapple.",
            price: 1000,
            category: "drinks",
            portion: "50cl",
          },
          {
            name: "Chapman",
            description: "Classic Nigerian Chapman with cucumber and orange.",
            price: 2500,
            category: "drinks",
            portion: "50cl",
          },
          {
            name: "Fresh Juice",
            description: "Pineapple, orange or watermelon, pressed to order.",
            price: 2000,
            category: "drinks",
            portion: "50cl",
          },
          { name: "Bottled Water", description: "Still water.", price: 400, category: "drinks", portion: "75cl" },
          {
            name: "Soft Drink",
            description: "Chilled can of soft drink.",
            price: 700,
            category: "drinks",
            portion: "33cl",
          },
        ],
      },
    ],
  },
];

/** Highlighted on the homepage when first seeded. Admins change these any time. */
export const featuredRestaurants = ["ata-rodo-kitchen", "ewedu-and-co", "ember-grill-house"];
export const featuredItems = [
  "Jollof Rice",
  "Ofada Rice and Ayamase",
  "Amala and Ewedu",
  "Pounded Yam and Egusi",
  "Beef Suya",
  "Chicken Shawarma",
  "Akara and Pap",
  "Chapman",
];

/** Demo promo codes, labelled as such. They work at checkout and can be deleted in the admin dashboard. */
export const demoPromos = [
  {
    code: "WELCOME10",
    description: "10% off your first order, up to ₦1,500 (demo offer)",
    discountType: "percentage" as const,
    value: 1000, // basis points
    maxDiscountKobo: naira(1500),
    minOrderKobo: naira(3000),
    perUserLimit: 1,
  },
  {
    code: "STUDENT500",
    description: "₦500 off student-friendly orders above ₦4,000 (demo offer)",
    discountType: "fixed" as const,
    value: naira(500),
    maxDiscountKobo: null,
    minOrderKobo: naira(4000),
    perUserLimit: 3,
  },
];

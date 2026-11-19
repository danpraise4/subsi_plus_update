export type RailProduct = {
  id: string
  name: string
  price: number
  image: string
}

/** Seed garments for the hero rail — real catalog wiring comes later. */
export const HERO_RAIL_PRODUCTS: RailProduct[] = [
  {
    id: "tee-black",
    name: "Noir Tee",
    price: 48,
    image: "/garments/tee-black.png",
  },
  {
    id: "hoodie-navy",
    name: "Harbour Hoodie",
    price: 98,
    image: "/garments/hoodie-navy.png",
  },
  {
    id: "hoodie-charcoal",
    name: "Ash Hoodie",
    price: 95,
    image: "/garments/hoodie-charcoal.png",
  },
  {
    id: "hoodie-burgundy",
    name: "Wine Hoodie",
    price: 98,
    image: "/garments/hoodie-burgundy.png",
  },
  {
    id: "sweat-cream",
    name: "Camp Sweat",
    price: 78,
    image: "/garments/sweat-cream.png",
  },
  {
    id: "jacket-olive",
    name: "Field Jacket",
    price: 165,
    image: "/garments/jacket-olive.png",
  },
  {
    id: "jacket-denim",
    name: "Denim Trucker",
    price: 140,
    image: "/garments/jacket-denim.png",
  },
  {
    id: "bomber-black",
    name: "Night Bomber",
    price: 185,
    image: "/garments/bomber-black.png",
  },
]

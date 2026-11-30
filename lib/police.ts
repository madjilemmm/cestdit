import { Inter, Titan_One } from "next/font/google";

export const titan = Titan_One({
  weight: "400",
  subsets: ["latin"],
  variable: "--police-titan",
  display: "swap",
});

export const inter = Inter({
  weight: ["500", "600", "700", "800"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--police-inter",
  display: "swap",
});

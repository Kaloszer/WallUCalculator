import type { Metadata } from "next";
import { HouseSampleLoader } from "./HouseSampleLoader";

export const metadata: Metadata = {
  title: "House view",
  description: "See your wall build-up on a house and inspect every layer at the cutaway corner.",
};

export default function Page() {
  return <HouseSampleLoader />;
}

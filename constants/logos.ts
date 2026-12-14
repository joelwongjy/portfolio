import { StaticImageData } from "next/image";

import BantuLogo from "@/public/bantu.png";
import GDSC from "@/public/gdsc.png";
import Kisi from "@/public/kisi.png";
import NUS from "@/public/nus.png";
import Propel from "@/public/propel.svg";
import Shopee from "@/public/shopee.png";
import TikTok from "@/public/tiktok.svg";
import TikTokWhite from "@/public/tiktok-white.svg";

export const organisationToLogo: { [key: string]: string | StaticImageData } = {
  bantu: BantuLogo,
  gdsc: GDSC,
  shopee: Shopee,
  propel: Propel,
  kisi: Kisi,
  nus: NUS,
  tiktok: TikTok,
  tiktokWhite: TikTokWhite,
};

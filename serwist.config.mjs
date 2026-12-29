// @ts-check
import { serwist } from "@serwist/next/config";

export default serwist({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  globIgnores: [".next/server/app/admin/**", ".next/server/app/admin.html"],
});

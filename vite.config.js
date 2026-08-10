import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base must match the repo name so asset URLs resolve on
// https://<user>.github.io/LakeMotelPayroll/
export default defineConfig({
  plugins: [react()],
  base: "/LakeMotelPayroll/",
});

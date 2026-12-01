import { defineEventHandler, sendRedirect } from "h3";

import { defaultLocale } from "@/config/i18n.config";

export default defineEventHandler((event) => sendRedirect(event, `/${defaultLocale}/v`, 302));

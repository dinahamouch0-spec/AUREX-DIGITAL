import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
const preinstalled = '/opt/pw-browsers/chromium';
export const launch = () => chromium.launch(existsSync(preinstalled) ? { executablePath: preinstalled } : {});

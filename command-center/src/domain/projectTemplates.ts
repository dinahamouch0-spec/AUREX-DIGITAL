/** Starting points for a project. Everything added is ordinary, editable text, and nothing starts ticked. */
import type { ServiceType } from './constants';
import { make, newId, type Project, type Task } from './schema';

export interface ProjectTemplate { name: string; service: ServiceType; milestones: string[]; deliverables: string[]; checklist: string[]; tasks: string[] }
const COMMON = ['Discovery: agree goals, content and scope', 'Design: prepare the layout for approval', 'Development: build the approved design', 'Testing: check phones, browsers and forms', 'Client Review: share the preview link', 'Revisions: apply the agreed changes', 'Delivery: publish and hand over'];
const CHECK = ['Works on phone, tablet and desktop', 'Links and forms tested', 'Page titles and descriptions written', 'Images optimised', 'Client has approved the final version', 'Access and files handed over'];
export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  { name: 'Landing Page', service: 'Landing page', milestones: ['Content agreed', 'Design approved', 'Page built', 'Published'], deliverables: ['One-page design', 'Responsive page', 'Contact or lead form'], checklist: CHECK, tasks: COMMON },
  { name: 'Business Website', service: 'Business website', milestones: ['Sitemap agreed', 'Homepage design approved', 'All pages built', 'Client review complete', 'Published'], deliverables: ['Homepage', 'About page', 'Services page', 'Contact page'], checklist: [...CHECK, 'Domain and email checked'], tasks: COMMON },
  { name: 'Product Catalog', service: 'Product catalog', milestones: ['Product list received', 'Catalog layout approved', 'Products added', 'Published'], deliverables: ['Category pages', 'Product pages', 'Enquiry button'], checklist: [...CHECK, 'Prices and names checked by the client'], tasks: [...COMMON.slice(0, 1), 'Discovery: collect product names, prices and photos', ...COMMON.slice(1)] },
  { name: 'E-commerce Website', service: 'E-commerce', milestones: ['Store structure agreed', 'Design approved', 'Products added', 'Checkout tested', 'Published'], deliverables: ['Homepage', 'Product and category pages', 'Cart and checkout', 'Shipping and policy pages'], checklist: [...CHECK, 'Test order placed and refunded', 'Taxes and shipping confirmed by the client'], tasks: [...COMMON.slice(0, 3), 'Development: set up payments and shipping', ...COMMON.slice(3)] },
];
/** Adds what is missing and leaves everything already there alone. */
export function applyTemplate(p: Project, t: ProjectTemplate, existing: Task[]): { project: Project; tasks: Task[] } {
  const add = <T extends { title: string }>(have: T[], want: string[], row: (title: string) => T) => [...have, ...want.filter((w) => !have.some((h) => h.title.trim().toLowerCase() === w.toLowerCase())).map(row)];
  const item = (title: string) => ({ id: newId('i'), title, done: false });
  return {
    project: { ...p, service: p.service === 'Unclassified' ? t.service : p.service, milestones: add(p.milestones, t.milestones, (title) => ({ ...item(title), date: '' })), deliverables: add(p.deliverables, t.deliverables, item), deliveryChecklist: add(p.deliveryChecklist, t.checklist, item) },
    tasks: t.tasks.filter((x) => !existing.some((e) => e.projectId === p.id && e.title === x)).map((title) => make('tasks', { title, area: 'Project', projectId: p.id, clientId: p.clientId })),
  };
}

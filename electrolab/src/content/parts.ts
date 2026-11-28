export type PartId = 'knob' | 'rod' | 'stopper' | 'leaves' | 'glass' | 'base';

export interface PartInfo {
  id: PartId;
  name: string;
  material: string;
  role: string;
  function: string;
}

export const PARTS: PartInfo[] = [
  {
    id: 'knob',
    name: 'Metal Knob',
    material: 'Conductor · brass',
    role: 'Collects charge',
    function:
      'The rounded metal top receives charge by contact or responds to a nearby charge by induction. Its smooth, curved shape reduces charge leaking into the air.',
  },
  {
    id: 'rod',
    name: 'Conducting Rod',
    material: 'Conductor · brass',
    role: 'Carries charge',
    function:
      'A metal rod connects the knob to the leaves. Electrons move freely along it, so charge can travel between the top and the bottom of the instrument.',
  },
  {
    id: 'stopper',
    name: 'Insulating Stopper',
    material: 'Insulator · rubber / ebonite',
    role: 'Holds and isolates',
    function:
      'The stopper holds the rod in place and electrically isolates it from the container, so charge cannot easily escape from the metal parts.',
  },
  {
    id: 'leaves',
    name: 'Gold Leaves',
    material: 'Conductor · gold leaf',
    role: 'Show the charge',
    function:
      'Two extremely thin, light leaves hang from the end of the rod. When they carry the same kind of charge they repel and spread apart. Gold leaf is used because it is very light and flexible.',
  },
  {
    id: 'glass',
    name: 'Glass Container',
    material: 'Insulator · glass',
    role: 'Protects the leaves',
    function:
      'The transparent case shields the delicate leaves from air currents and dust while still letting us observe them clearly.',
  },
  {
    id: 'base',
    name: 'Supporting Base',
    material: 'Wood / metal',
    role: 'Keeps it stable',
    function:
      'A heavy, stable base keeps the instrument upright and still, so leaf movement is caused by charge — not by vibration or tilting.',
  },
];

export const PART_BY_ID = Object.fromEntries(PARTS.map((p) => [p.id, p])) as Record<PartId, PartInfo>;

/**
 * A permanent DOM layer for 3D annotations (drei <Html>). Keeping labels outside the
 * canvas container means they can be removed safely when the 3D view unmounts.
 */
export const labelLayer = { current: null as HTMLElement | null };

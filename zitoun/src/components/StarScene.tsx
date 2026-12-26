import { ProductKind } from '../domain/catalog';

export interface StarSceneProps { kind: ProductKind; shiftX: number; shiftY: number; onLost: () => void }

// Sur Android (application native), pas de scène animée: l'accueil classique reste affiché. La version web est dans StarScene.web.tsx.
export const starSceneSupported = (): boolean => false;
export function StarScene(_props: StarSceneProps) { return null; }

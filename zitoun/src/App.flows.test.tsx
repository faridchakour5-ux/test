import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { AppState, BackHandler, Linking, Share } from 'react-native';
import App from '../App';
import { STORAGE_KEY } from './state/data';
import { t } from './i18n/strings';

jest.mock('./config/shop', () => ({ ...jest.requireActual('./config/shop'), sellerWhatsapp: () => process.env.TEST_SELLER ?? null }));

const NOW = new Date(2026, 10, 23, 10, 0); // lundi 23 novembre 2026
const clock = () => NOW;
const boot = async () => { await render(<App clock={clock} />); await act(async () => {}); };
const press = async (id: string) => { await fireEvent.press(await screen.findByTestId(id)); };
const type = async (id: string, text: string) => { await fireEvent.changeText(await screen.findByTestId(id), text); };
let openURL: jest.SpyInstance;

beforeEach(async () => {
  process.env.TEST_SELLER = '212612345678';
  await AsyncStorage.clear();
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true as never);
  openURL.mockClear(); // l'original est déjà un faux appel partagé: on ne compte que ce test
});
afterEach(async () => { cleanup(); jest.restoreAllMocks(); delete process.env.TEST_SELLER; });

async function orderOneOil() {
  await press('start-order');
  await press('cat-oil');
  await press('oil-saiss-doux');
  await press('pack-can5');
  await press('plus'); // 2 × 5 L = 10 L
  await press('add-to-order');
  await press('cart-next');
}
async function fillDelivery(over: Partial<Record<'name' | 'phone' | 'address', string>> = {}) {
  await type('field-name', over.name ?? 'Amina B.');
  await type('field-phone', over.phone ?? '06 12 34 56 78');
  await press('city-casablanca');
  await type('field-address', over.address ?? '12 rue des Orangers, Maârif');
  await press('day-2026-11-25');
  await press('slot-morning');
}

describe('parcours de commande', () => {
  it('accueil: une marque, une phrase, une seule action principale', async () => {
    await boot();
    expect(await screen.findByText(t('fr', 'chooseOilSub'))).toBeTruthy();
    expect(screen.getByTestId('start-order')).toBeTruthy();
    expect(screen.queryByTestId('resume-order')).toBeNull(); // pas de commande en cours
  });

  it('commande complète: huile → litres → livraison → WhatsApp → confirmation, sauvegardée', async () => {
    await boot();
    await orderOneOil();
    expect(await screen.findByTestId('delivery')).toBeTruthy();
    await fillDelivery();
    await press('delivery-next');
    expect(await screen.findByTestId('review')).toBeTruthy();
    await press('send-whatsapp');
    await waitFor(() => expect(openURL).toHaveBeenCalledTimes(1));
    const url = openURL.mock.calls[0][0] as string;
    expect(url.startsWith('https://wa.me/212612345678?text=')).toBe(true);
    const message = decodeURIComponent(url.split('?text=')[1]);
    for (const part of ['Amina B.', '06 12 34 56 78', 'Casablanca', 'Doux du Saïss', '2 × Bidon 5 L', 'mer. 25 nov.', 'Matin', 'Remise volume (5 %)']) expect(message).toContain(part);
    expect(await screen.findByTestId('done')).toBeTruthy();
    expect(screen.getByText(t('fr', 'doneAsk'))).toBeTruthy();
    // La commande est gardée, le panier est vidé, la date n'est pas conservée.
    await act(async () => { await new Promise((r) => setTimeout(r, 450)); });
    const saved = JSON.parse((await AsyncStorage.getItem(STORAGE_KEY)) as string);
    expect(saved.orders).toHaveLength(1);
    expect(saved.orders[0].lines).toEqual([{ oilId: 'saiss-doux', packagingId: 'can5', count: 2 }]);
    expect(saved.cart).toEqual([]);
    expect(saved.customer).toMatchObject({ name: 'Amina B.', day: '' });
  });

  it('le message n\'est pas lié à la langue de l\'écran: le vendeur le reçoit en français', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ lang: 'ar' }));
    await boot();
    expect(await screen.findByText(t('ar', 'chooseOilSub'))).toBeTruthy();
    await orderOneOil();
    await fillDelivery();
    await press('delivery-next');
    await press('send-whatsapp');
    await waitFor(() => expect(openURL).toHaveBeenCalled());
    expect(decodeURIComponent((openURL.mock.calls[0][0] as string).split('?text=')[1])).toContain('Commande ZT-'); // « Commande » = français, pas « الطلب »
  });

  it('formulaire incomplet: erreurs en toutes lettres seulement après une tentative, et on ne passe pas', async () => {
    await boot();
    await orderOneOil();
    expect(screen.queryByText(t('fr', 'eName'))).toBeNull();
    await press('delivery-next');
    expect(await screen.findByText(t('fr', 'eName'))).toBeTruthy();
    expect(screen.getByText(t('fr', 'ePhone'))).toBeTruthy();
    expect(screen.getByText(t('fr', 'eCity'))).toBeTruthy();
    expect(screen.getByText(t('fr', 'eAddress'))).toBeTruthy();
    expect(screen.getByText(t('fr', 'eDate'))).toBeTruthy();
    expect(screen.getByText(t('fr', 'eSlot'))).toBeTruthy();
    expect(screen.queryByTestId('review')).toBeNull();
    await fillDelivery({ phone: '0512345678' });
    await press('delivery-next');
    expect(await screen.findByText(t('fr', 'ePhone'))).toBeTruthy();
  });

  it('changer de ville efface une date devenue trop proche', async () => {
    await boot();
    await orderOneOil();
    await press('city-casablanca');
    await press('day-2026-11-24'); // Casablanca: dès demain
    await press('city-oujda'); // Oujda: 3 jours de délai
    expect(screen.queryByTestId('day-2026-11-24')).toBeNull();
    await press('delivery-next');
    expect(await screen.findByText(t('fr', 'eDate'))).toBeTruthy();
  });

  it('dates: 9 jours proposés, « Voir plus de dates » en montre davantage', async () => {
    await boot();
    await orderOneOil();
    await press('city-casablanca');
    expect(screen.getByTestId('day-2026-11-24')).toBeTruthy();
    expect(screen.queryByTestId('day-2026-12-10')).toBeNull();
    await press('more-dates');
    expect(await screen.findByTestId('day-2026-12-10')).toBeTruthy();
    expect(screen.queryByTestId('more-dates')).toBeNull();
  });

  it('fiche huile: acidité, récolte, variété et prix au litre du conditionnement choisi', async () => {
    await boot();
    await press('start-order');
    await press('cat-oil');
    await press('oil-rif-intense');
    expect(await screen.findByText(/0,5 %/)).toBeTruthy();
    expect(screen.getByText(t('fr', 'acidityLabel'))).toBeTruthy();
    await press('pack-bottle1'); // la bouteille en verre coûte 8 DH de plus par litre
    expect(await screen.findByText('113\u00A0DH / L')).toBeTruthy();
  });

  it('sans numéro WhatsApp du vendeur: message clair, rien n\'est ouvert ni enregistré', async () => {
    delete process.env.TEST_SELLER;
    await boot();
    await orderOneOil();
    await fillDelivery();
    await press('delivery-next');
    await press('send-whatsapp');
    expect(await screen.findByText(t('fr', 'eSeller'))).toBeTruthy();
    expect(openURL).not.toHaveBeenCalled();
    expect(screen.queryByTestId('done')).toBeNull();
  });

  it('WhatsApp impossible à ouvrir: on propose de partager le message', async () => {
    openURL.mockRejectedValue(new Error('no handler'));
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' } as never);
    await boot();
    await orderOneOil();
    await fillDelivery();
    await press('delivery-next');
    await press('send-whatsapp');
    expect(await screen.findByText(t('fr', 'doneNoWhatsapp'))).toBeTruthy();
    await press('share-message');
    expect(share).toHaveBeenCalledWith({ message: expect.stringContaining('Amina B.') });
  });

  it('double appui sur « Envoyer »: une seule ouverture, une seule commande', async () => {
    let release!: () => void;
    openURL.mockImplementation(() => new Promise<boolean>((r) => { release = () => r(true); }));
    await boot();
    await orderOneOil();
    await fillDelivery();
    await press('delivery-next');
    const send = await screen.findByTestId('send-whatsapp');
    await fireEvent.press(send);
    await fireEvent.press(send);
    await act(async () => { release(); });
    expect(openURL).toHaveBeenCalledTimes(1);
    await screen.findByTestId('done');
    await act(async () => { await new Promise((r) => setTimeout(r, 450)); });
    expect(JSON.parse((await AsyncStorage.getItem(STORAGE_KEY)) as string).orders).toHaveLength(1);
  });
});

describe('version de démonstration (web)', () => {
  const OLD = process.env.EXPO_PUBLIC_DEMO;
  beforeEach(() => { process.env.EXPO_PUBLIC_DEMO = '1'; });
  afterEach(() => { if (OLD === undefined) delete process.env.EXPO_PUBLIC_DEMO; else process.env.EXPO_PUBLIC_DEMO = OLD; });

  it('étiquette « Démo » sur l\'accueil; commande complète SANS rien ouvrir ni envoyer, message montré à l\'écran', async () => {
    delete process.env.TEST_SELLER; // même sans numéro de vendeur
    await boot();
    expect(await screen.findByTestId('demo-badge')).toBeTruthy();
    await orderOneOil();
    await fillDelivery();
    await press('delivery-next');
    await press('send-whatsapp');
    expect(await screen.findByText(t('fr', 'doneDemo'))).toBeTruthy();
    expect(openURL).not.toHaveBeenCalled();
    expect(screen.getByText(/Amina B\./)).toBeTruthy(); // le message du vendeur est visible
    expect(screen.queryByTestId('share-message')).toBeNull();
  });
  it('hors démonstration: pas d\'étiquette', async () => {
    delete process.env.EXPO_PUBLIC_DEMO;
    await boot();
    await screen.findByTestId('start-order');
    expect(screen.queryByTestId('demo-badge')).toBeNull();
  });
});

describe('panier et navigation', () => {
  it('ajouter une autre huile fusionne le total de litres (la remise suit le TOTAL)', async () => {
    await boot();
    await press('start-order');
    await press('cat-oil');
  await press('oil-saiss-doux');
    await press('pack-can5');
    await press('add-to-order'); // 5 L
    await press('add-another');
    await press('cat-oil');
    await press('oil-rif-intense');
    await press('pack-can5');
    await press('add-to-order'); // 5 L de plus = 10 L: -5 %
    expect(await screen.findByText(/Remise volume \(5 %\)/)).toBeTruthy();
  });

  it('retirer la dernière ligne: commande vide, on peut en recommencer une', async () => {
    await boot();
    await press('start-order');
    await press('cat-oil');
  await press('oil-saiss-doux');
    await press('add-to-order');
    await fireEvent.press(await screen.findByLabelText(t('fr', 'remove')));
    expect(await screen.findByText(t('fr', 'emptyOrder'))).toBeTruthy();
    expect(screen.getByTestId('add-another')).toBeTruthy();
  });

  it('une commande en cours est proposée sur l\'accueil (reprendre)', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ cart: [{ oilId: 'saiss-doux', packagingId: 'can5', count: 1 }] }));
    await boot();
    await press('resume-order');
    expect(await screen.findByTestId('cart')).toBeTruthy();
  });

  it('retour d\'Android: remonte d\'un écran, sur l\'accueil laisse le système fermer l\'application', async () => {
    const handlers: (() => boolean | null | undefined)[] = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation(((_e: string, h: () => boolean) => { handlers.push(h); return { remove: () => { const i = handlers.indexOf(h); if (i >= 0) handlers.splice(i, 1); } }; }) as never);
    await boot();
    const back = () => handlers[handlers.length - 1]?.();
    expect(back()).toBe(false); // accueil
    await press('start-order');
    await act(async () => { expect(back()).toBe(true); });
    expect(await screen.findByTestId('home')).toBeTruthy();
  });

  it('historique: « Commander à nouveau » remet les lignes au panier', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ orders: [{ id: 'ZT-261101-ABCD', createdAt: '2026-11-01T10:00:00.000Z', lines: [{ oilId: 'rif-intense', packagingId: 'can2', count: 3 }], liters: 6, total: 700, cityId: 'rabat', day: '2026-11-04' }] }));
    await boot();
    await press('open-orders');
    expect(await screen.findByText('Intense du Rif')).toBeTruthy();
    await press('reorder-ZT-261101-ABCD');
    expect(await screen.findByTestId('cart')).toBeTruthy();
    expect(screen.getByText(/3 × Bidon 2 L/)).toBeTruthy();
  });

  it('réglages: la langue et la palette changent l\'écran et sont sauvegardées', async () => {
    await boot();
    await press('open-settings');
    await press('palette-majorelle');
    await press('size-large');
    expect(screen.getByTestId('bg-light').props.accessibilityState).toMatchObject({ selected: true });
    await press('bg-dark');
    await press('lang-ar');
    expect(await screen.findByText(t('ar', 'settings'))).toBeTruthy();
    await act(async () => { await new Promise((r) => setTimeout(r, 450)); });
    const saved = JSON.parse((await AsyncStorage.getItem(STORAGE_KEY)) as string);
    expect(saved).toMatchObject({ lang: 'ar', palette: 'majorelle', textSize: 'large', appearance: 'dark' });
  });

  it('amlou et miel: choisir un pot, le panier à part des litres, message au vendeur avec le poids', async () => {
    await boot();
    await press('start-order');
    await press('cat-amlou');
    await press('treat-amlou-argan');
    await press('pack-jar1000');
    await press('plus'); // 2 pots de 1 kg
    expect(await screen.findByText(t('fr', 'weightTotal').replace('{weight}', '2 kg'))).toBeTruthy();
    await press('add-to-order');
    expect(await screen.findByTestId('cart')).toBeTruthy();
    expect(screen.getByText(/2 × Pot 1 kg · 2 kg/)).toBeTruthy();
    await press('add-another');
    await press('cat-honey');
    await press('treat-miel-thym');
    await press('add-to-order'); // 1 pot de 500 g (par défaut)
    await press('cart-next');
    await fillDelivery();
    await press('delivery-next');
    await press('send-whatsapp');
    await waitFor(() => expect(openURL).toHaveBeenCalledTimes(1));
    const message = decodeURIComponent((openURL.mock.calls[0][0] as string).split('?text=')[1]);
    for (const part of ['Amlou à l\'argan', '2 × Pot 1 kg = 2 kg', 'Miel de thym', '1 × Pot 500 g = 500 g']) expect(message).toContain(part);
    expect(message).not.toContain('Remise');
  });

  it('un panier avec seulement de l\'amlou propose quand même « Votre commande » sur l\'accueil', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ cart: [{ oilId: 'miel-oranger', packagingId: 'jar250', count: 1 }] }));
    await boot();
    await press('resume-order');
    expect(await screen.findByTestId('cart')).toBeTruthy();
  });

  it('langue choisie dès l\'accueil (arabe, anglais), sauvegardée', async () => {
    await boot();
    await press('home-lang-en');
    expect(await screen.findByText(t('en', 'chooseOilSub'))).toBeTruthy();
    expect(screen.getByLabelText('English').props.accessibilityState).toMatchObject({ selected: true });
    await press('home-lang-ar');
    expect(await screen.findByText(t('ar', 'chooseOilSub'))).toBeTruthy();
    await act(async () => { await new Promise((r) => setTimeout(r, 450)); });
    expect(JSON.parse((await AsyncStorage.getItem(STORAGE_KEY)) as string).lang).toBe('ar');
  });

  it('en anglais: la commande complète fonctionne (et le vendeur reçoit toujours le message en français)', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ lang: 'en' }));
    await boot();
    expect(await screen.findByText('Order')).toBeTruthy();
    await orderOneOil();
    expect(await screen.findByText(t('en', 'delivery'))).toBeTruthy();
    await fillDelivery();
    await press('delivery-next');
    await press('send-whatsapp');
    await waitFor(() => expect(openURL).toHaveBeenCalled());
    expect(decodeURIComponent((openURL.mock.calls[0][0] as string).split('?text=')[1])).toContain('Commande ZT-');
  });

  it('sauvegarde abîmée: l\'application démarre quand même avec les valeurs par défaut', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, '{pas du json');
    await boot();
    expect(await screen.findByTestId('start-order')).toBeTruthy();
  });
});

describe('jour et nuit', () => {
  it('le bouton de l\'accueil change le thème de toute l\'application et le choix est gardé', async () => {
    await boot();
    await press('toggle-night');
    await waitFor(async () => expect(JSON.parse((await AsyncStorage.getItem(STORAGE_KEY))!)).toMatchObject({ appearance: 'dark' }));
    await press('toggle-night');
    await waitFor(async () => expect(JSON.parse((await AsyncStorage.getItem(STORAGE_KEY))!)).toMatchObject({ appearance: 'light' }));
  });
});

describe('corrections de l\'audit', () => {
  const saved = async () => { await act(async () => { await new Promise((r) => setTimeout(r, 450)); }); return JSON.parse((await AsyncStorage.getItem(STORAGE_KEY)) as string); };
  const upToSend = async () => { await boot(); await orderOneOil(); await fillDelivery(); await press('delivery-next'); await press('send-whatsapp'); await screen.findByTestId('done'); };

  it('commande jamais perdue: « pas encore envoyée » jusqu\'à la réponse du client, et WhatsApp se rouvre avec le même message', async () => {
    await upToSend();
    expect((await saved()).orders[0]).toMatchObject({ sent: false, message: expect.stringContaining('Amina B.') });
    await press('done-reopen');
    await waitFor(() => expect(openURL).toHaveBeenCalledTimes(2));
    expect(openURL.mock.calls[1][0]).toBe(openURL.mock.calls[0][0]);
    await press('done-later');
    await press('unsent-order'); // rappel sur l'accueil
    const { id } = (await saved()).orders[0];
    expect(await screen.findByText(t('fr', 'notSent'))).toBeTruthy();
    await press(`send-${id}`);
    await waitFor(() => expect(openURL).toHaveBeenCalledTimes(3));
    await press('done-sent');
    expect(await screen.findByText(t('fr', 'doneThanks'))).toBeTruthy();
    await press('done-button');
    expect(screen.queryByTestId('unsent-order')).toBeNull();
    expect((await saved()).orders).toEqual([expect.objectContaining({ sent: true, message: '' })]);
  });

  it('date dépassée: on ne renvoie pas une commande impossible, on propose de recommander', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ orders: [{ id: 'ZT-1', createdAt: '2026-11-01T10:00:00.000Z', lines: [{ oilId: 'saiss-doux', packagingId: 'can5', count: 2 }], liters: 10, total: 900, cityId: 'rabat', day: '2026-11-04', sent: false, message: 'Bonjour' }] }));
    await boot();
    await press('open-orders');
    expect(await screen.findByText(t('fr', 'tooLate'))).toBeTruthy();
    expect(screen.queryByTestId('send-ZT-1')).toBeNull();
    expect(screen.getByTestId('reorder-ZT-1')).toBeTruthy();
    expect(screen.getByText(/2 × Bidon 5 L/)).toBeTruthy();
    expect(screen.getByText(/Livraison: .*Rabat/)).toBeTruthy();
  });

  it('passage dans une autre application: sauvegarde immédiate, sans attendre le minuteur', async () => {
    const listeners: ((s: string) => void)[] = [];
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((_e: string, h: (s: string) => void) => { listeners.push(h); return { remove: () => {} }; }) as never);
    await boot();
    await press('toggle-night');
    await act(async () => { listeners.forEach((h) => h('background')); });
    expect(JSON.parse((await AsyncStorage.getItem(STORAGE_KEY)) as string)).toMatchObject({ appearance: 'dark' });
  });

  it('autre ville: le nom écrit par le client part au vendeur, frais à confirmer', async () => {
    await boot();
    await orderOneOil();
    await fillDelivery();
    await press('city-other');
    await press('day-2026-11-26');
    await press('delivery-next');
    expect(await screen.findByText(t('fr', 'eCity'))).toBeTruthy(); // nom de la ville oublié
    await type('field-city', 'Safi');
    await press('delivery-next');
    expect(await screen.findByText(t('fr', 'feeToConfirm'))).toBeTruthy();
    await press('send-whatsapp');
    await waitFor(() => expect(openURL).toHaveBeenCalled());
    expect(decodeURIComponent(openURL.mock.calls[0][0] as string)).toContain('Ville : Safi');
  });

  it('une question: WhatsApp s\'ouvre avec le vendeur', async () => {
    await boot();
    await press('open-settings');
    await press('contact-seller');
    expect(decodeURIComponent(openURL.mock.calls[0][0] as string)).toBe(`https://wa.me/212612345678?text=${t('fr', 'contactMessage')}`);
  });
  it('sans numéro de vendeur: pas de bouton « une question »', async () => {
    delete process.env.TEST_SELLER;
    await boot();
    await press('open-settings');
    expect(screen.queryByTestId('contact-seller')).toBeNull();
  });

  it('effacer mes données: demande confirmation, puis efface tout sauf la langue et l\'apparence', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ lang: 'en', palette: 'majorelle', customer: { name: 'Amina B.', address: '12 rue' }, cart: [{ oilId: 'saiss-doux', packagingId: 'can5', count: 1 }], orders: [{ id: 'ZT-1', createdAt: '2026-11-01T10:00:00.000Z', lines: [{ oilId: 'saiss-doux', packagingId: 'can5', count: 1 }], liters: 5, total: 500, cityId: 'rabat', day: '2026-11-04' }] }));
    await boot();
    await press('open-settings');
    await press('erase');
    await press('erase-no');
    await press('erase');
    await press('erase-yes');
    expect(await screen.findByTestId('erased')).toBeTruthy();
    expect(await saved()).toMatchObject({ lang: 'en', palette: 'majorelle', cart: [], orders: [], customer: { name: '', address: '' } });
  });
});

// Jedno miejsce wyboru źródła danych. Dane wczytywane statycznie (fetch nie działa z file://).
// Prawdziwe dane/wydarzenia.json + dane/teksty.json mają pierwszeństwo przed dane/przyklad/*.
import przykladWydarzenia from '../../dane/przyklad/wydarzenia.json';
import przykladTeksty from '../../dane/przyklad/teksty.json';

const prawdziweWydarzenia = Object.values(
  import.meta.glob('../../dane/wydarzenia.json', { eager: true, import: 'default' })
)[0];
const prawdziweTeksty = Object.values(
  import.meta.glob('../../dane/teksty.json', { eager: true, import: 'default' })
)[0];

export const uzywaPrawdziwych = Boolean(prawdziweWydarzenia && prawdziweTeksty);
export const wydarzenia = uzywaPrawdziwych ? prawdziweWydarzenia : przykladWydarzenia;
export const teksty = uzywaPrawdziwych ? prawdziweTeksty : przykladTeksty;

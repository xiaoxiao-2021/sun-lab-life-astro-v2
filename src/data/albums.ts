import manifest from './generated/albums.json';
export type Photo = { hash:string; thumb:string; large:string; title:string; note?:string; alt:string; width:number; height:number; source?:string };
export type Album = { id:string; folder:string|null; name:string; description:string; coordinates:number[]|null; cover?:string; photos:Photo[] };
export const albums = manifest.albums as Album[];
export const photoUrl = (file:string) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/images/photography/${encodeURIComponent(file)}`;

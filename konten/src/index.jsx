import { Composition, registerRoot, Still } from 'remotion';
import { CaraBeli } from './CaraBeli.jsx';
import { Slide } from './Carousel.jsx';
import { ChatHisHer } from './ChatHisHer.jsx';
import { CowokCewek } from './CowokCewek.jsx';
import { Dirombak } from './Dirombak.jsx';
import { GachaOutfit } from './GachaOutfit.jsx';
import { HisJadiHers } from './HisJadiHers.jsx';
import { IsiTas } from './IsiTas.jsx';
import { chatTiming, cowokCewekTiming, dirombakTiming, FPS, hisHersTiming, isiTasTiming, ulanganTiming } from './layout.js';
import { OutfitNempel } from './OutfitNempel.jsx';
import { PilihTas } from './PilihTas.jsx';
import { Ulangan } from './Ulangan.jsx';
import contoh from './contoh.json';

const video = { width: 1080, height: 1920, fps: FPS };

registerRoot(() => (
  <>
    <Composition id="Chat" component={ChatHisHer} {...video} durationInFrames={1} defaultProps={contoh.Chat} calculateMetadata={({ props }) => ({ durationInFrames: chatTiming(props).duration })} />
    <Composition id="Gacha" component={GachaOutfit} {...video} durationInFrames={450} defaultProps={contoh.Gacha} />
    <Still id="Carousel" component={Slide} width={1080} height={1350} defaultProps={contoh.Carousel} />
    <Composition id="IsiTas" component={IsiTas} {...video} durationInFrames={1} defaultProps={contoh.IsiTas} calculateMetadata={({ props }) => ({ durationInFrames: isiTasTiming(props.items.length).duration })} />
    <Composition id="Dirombak" component={Dirombak} {...video} durationInFrames={dirombakTiming().duration} defaultProps={contoh.Dirombak} />
    <Composition id="CowokCewek" component={CowokCewek} {...video} durationInFrames={1} defaultProps={contoh.CowokCewek} calculateMetadata={({ props }) => ({ durationInFrames: cowokCewekTiming(props.items.length).duration })} />

    {/* Post yang di-pin di profil, dibikin ulang cuma kalau tampilan webnya berubah: node scripts/cara-beli.mjs */}
    <Still id="CaraBeli" component={CaraBeli} width={1080} height={1350} defaultProps={contoh.CaraBeli} />

    {/* Baru contoh, belum dipakai tugas harian. */}

    <Composition id="Ulangan" component={Ulangan} {...video} durationInFrames={1} defaultProps={contoh.Ulangan} calculateMetadata={({ props }) => ({ durationInFrames: ulanganTiming(props.questions).duration })} />
    <Composition id="HisJadiHers" component={HisJadiHers} {...video} durationInFrames={1} defaultProps={contoh.HisJadiHers} calculateMetadata={({ props }) => ({ durationInFrames: hisHersTiming(props.steals.length).duration })} />

    {/* Dua contoh lama, barangnya masih ditulis langsung di kode. */}
    <Composition id="OutfitNempel" component={OutfitNempel} {...video} durationInFrames={345} />
    <Composition id="PilihTas" component={PilihTas} {...video} durationInFrames={291} />
  </>
));

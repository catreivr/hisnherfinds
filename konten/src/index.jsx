import { Composition, registerRoot, Still } from 'remotion';
import { Slide } from './Carousel.jsx';
import { ChatHisHer } from './ChatHisHer.jsx';
import { GachaOutfit } from './GachaOutfit.jsx';
import { chatTiming, FPS } from './layout.js';
import { OutfitNempel } from './OutfitNempel.jsx';
import { PilihTas } from './PilihTas.jsx';
import contoh from './contoh.json';

const video = { width: 1080, height: 1920, fps: FPS };

registerRoot(() => (
  <>
    <Composition id="Chat" component={ChatHisHer} {...video} durationInFrames={1} defaultProps={contoh.Chat} calculateMetadata={({ props }) => ({ durationInFrames: chatTiming(props).duration })} />
    <Composition id="Gacha" component={GachaOutfit} {...video} durationInFrames={450} defaultProps={contoh.Gacha} />
    <Still id="Carousel" component={Slide} width={1080} height={1350} defaultProps={contoh.Carousel} />

    {/* Dua contoh lama, barangnya masih ditulis langsung di kode. */}
    <Composition id="OutfitNempel" component={OutfitNempel} {...video} durationInFrames={345} />
    <Composition id="PilihTas" component={PilihTas} {...video} durationInFrames={291} />
  </>
));

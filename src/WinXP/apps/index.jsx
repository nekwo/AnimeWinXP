import InternetExplorer from './InternetExplorer';
import Minesweeper from './Minesweeper';
import ErrorBox from './ErrorBox';
import MyComputer from './MyComputer';
import Notepad from './Notepad';
import Winamp from './Winamp';
import Paint from './Paint';
import MediaPlayer from './MediaPlayer';
import Research from './Research';
import iePaper from 'assets/windowsIcons/ie-paper.png';
import ie from 'assets/windowsIcons/ie.png';
import mediaPlayer from 'assets/windowsIcons/846(16x16).png';
import mine from 'assets/minesweeper/mine-icon.png';
import error from 'assets/windowsIcons/897(16x16).png';
import computer from 'assets/windowsIcons/676(16x16).png';
import computerLarge from 'assets/windowsIcons/676(32x32).png';
import notepad from 'assets/windowsIcons/327(16x16).png';
import notepadLarge from 'assets/windowsIcons/327(32x32).png';
import winamp from 'assets/windowsIcons/winamp.png';
import paintLarge from 'assets/windowsIcons/680(32x32).png';
import paint from 'assets/windowsIcons/680(16x16).png';
import researchIcon from 'assets/windowsIcons/308(16x16).png';
import researchLarge from 'assets/windowsIcons/308(32x32).png';

const gen = () => {
  let id = -1;
  return () => {
    id += 1;
    return id;
  };
};
const genId = gen();
const genIndex = gen();
export const defaultAppState = [
  // {
  //   component: InternetExplorer,
  //   header: {
  //     title: 'Internet Explorer',
  //     icon: iePaper,
  //   },
  //   defaultSize: {
  //     width: 700,
  //     height: 500,
  //   },
  //   defaultOffset: {
  //     x: 130,
  //     y: 20,
  //   },
  //   resizable: true,
  //   minimized: false,
  //   maximized: window.innerWidth < 800,
  //   id: genId(),
  //   zIndex: genIndex(),
  // },                        
  
  // ,{
  //   component: Minesweeper,
  //   header: {
  //     title: 'Minesweeper',
  //     icon: mine,
  //   },
  //   defaultSize: {
  //     width: 0,
  //     height: 0,
  //   },
  //   defaultOffset: {
  //     x: 180,
  //     y: 170,
  //   },
  //   resizable: false,
  //   minimized: false,
  //   maximized: false,
  //   id: genId(),
  //   zIndex: genIndex(),
  //  },
  //,
  // {
  //   component: Winamp,
  //   header: {
  //     title: 'Winamp',
  //     icon: winamp,
  //     invisible: true,
  //   },
  //   defaultSize: {
  //     width: 0,
  //     height: 0,
  //   },
  //   defaultOffset: {
  //     x: 0,
  //     y: 0,
  //   },
  //   resizable: false,
  //   minimized: false,
  //   maximized: false,
  //   id: genId(),
  //   zIndex: genIndex(),
  // },
  {
    component: MyComputer,
    header: {
      title: 'My Computer',
      icon: computer,
    },
    defaultSize: {
      width: 660,
      height: 500,
    },
    defaultOffset: {
      x: 250,
      y: 40,
    },
    mobileSize: { width: 350, height: 320 },
    mobileOffset: { x: 20, y: 20 },
    resizable: true,
    minimized: false,
    maximized: false,
    id: genId(),
    zIndex: 8,
  },
  {
    component: MediaPlayer,
    header: {
      title: 'Windows Media Player',
      icon: mediaPlayer,
    },
    defaultSize: {
      width: 570,
      height: 693,
    },
    defaultOffset: {
      x: 250,
      y: 550,
    },
    resizable: true,
    minimized: false,
    maximized: false,
    mobileSize: { width: 300, height: 423 },
    mobileOffset: { x: 20, y: 270 },
    injectProps: {
      src: '/boi.mp4',
      autoPlayOnClick: true,
      defaultMuted: false,
      loop: false,
      priority: true,
    },
    id: genId(),
    zIndex: 11,
  },
  {
    component: MediaPlayer,
    header: {
      title: 'Windows Media Player',
      icon: mediaPlayer,
    },
    defaultSize: {
      width: 1040,
      height: 703,
    },
    defaultOffset: {
      x: 900,
      y: 520,
    },
    resizable: true,
    minimized: false,
    maximized: false,
    mobileSize: { width: 340, height: 316 },
    mobileOffset: { x: 20, y: 60 },
    injectProps: { src: '/moe.mp4', autoPlayOnClick: true, defaultMuted: true, loop: true },
    id: genId(),
    zIndex: genIndex(),
  },
  {
    component: MediaPlayer,
    header: {
      title: 'Windows Media Player',
      icon: mediaPlayer,
    },
    defaultSize: {
      width: 570,
      height: 693,
    },
    defaultOffset: {
      x: 1950,
      y: 580,
    },
    resizable: true,
    minimized: false,
    maximized: false,
    mobileSize: { width: 300, height: 423 },
    mobileOffset: { x: 340, y: 60 },
    injectProps: { src: '/videos/tomoko.mp4', autoPlayOnClick: true, defaultMuted: true, loop: true},
    id: genId(),
    zIndex: genIndex(),
  },
  {
    component: MediaPlayer,
    header: {
      title: 'Windows Media Player',
      icon: mediaPlayer,
    },
    defaultSize: {
      width: 570,
      height: 448,
    },
    defaultOffset: {
      x: 1950,
      y: 100,
    },
    resizable: true,
    minimized: false,
    maximized: false,
    mobileSize: { width: 300, height: 296 },
    mobileOffset: { x: 340, y: 500 },
    injectProps: { src: '/videos/monogatari_loud.mp4', autoPlayOnClick: true, defaultMuted: true, loop: true},
    id: genId(),
    zIndex: genIndex(),
  },
  {
    component: MediaPlayer,
    header: {
      title: 'Windows Media Player',
      icon: mediaPlayer,
    },
    defaultSize: {
      width: 570,
      height: 448,
    },
    defaultOffset: {
      x: 1150,
      y: 50,
    },
    resizable: true,
    minimized: false,
    maximized: false,
    mobileSize: { width: 300, height: 296 },
    mobileOffset: { x: 20, y: 580 },
    injectProps: { src: '/videos/tlr.mp4', autoPlayOnClick: true, defaultMuted: true, loop: true},
    id: genId(),
    zIndex: genIndex(),
  }
];

export const defaultIconState = [
  {
    id: 0,
    icon: ie,
    title: 'Internet Explorer',
    component: InternetExplorer,
    isFocus: false,
  },
  {
    id: 1,
    icon: mine,
    title: 'Minesweeper',
    component: Minesweeper,
    isFocus: false,
  },
  {
    id: 2,
    icon: computerLarge,
    title: 'My Computer',
    component: MyComputer,
    isFocus: false,
  },
  {
    id: 3,
    icon: notepadLarge,
    title: 'Notepad',
    component: Notepad,
    isFocus: false,
  },
  {
    id: 4,
    icon: winamp,
    title: 'Winamp',
    component: Winamp,
    isFocus: false,
  },
  {
    id: 5,
    icon: paintLarge,
    title: 'Paint',
    component: Paint,
    isFocus: false,
  },
  {
    id: 6,
    icon: mediaPlayer,
    title: 'Windows Media Player',
    component: MediaPlayer,
    isFocus: false,
  },
  {
    id: 7,
    icon: researchLarge,
    title: 'Research',
    component: Research,
    isFocus: false,
  },
];

export const appSettings = {
  'Internet Explorer': {
    header: {
      icon: iePaper,
      title: 'InternetExplorer',
    },
    component: InternetExplorer,
    defaultSize: {
      width: 700,
      height: 500,
    },
    defaultOffset: {
      x: 140,
      y: 30,
    },
    resizable: true,
    minimized: false,
    maximized: false,
    multiInstance: true,
  },
  Minesweeper: {
    header: {
      icon: mine,
      title: 'Minesweeper',
    },
    component: Minesweeper,
    defaultSize: {
      width: 0,
      height: 0,
    },
    defaultOffset: {
      x: 190,
      y: 180,
    },
    resizable: false,
    minimized: false,
    maximized: false,
    multiInstance: true,
  },
  Error: {
    header: {
      icon: error,
      title: 'C:\\',
      buttons: ['close'],
      noFooterWindow: true,
    },
    component: ErrorBox,
    defaultSize: {
      width: 380,
      height: 0,
    },
    defaultOffset: {
      x: window.innerWidth / 2 - 190,
      y: window.innerHeight / 2 - 60,
    },
    resizable: false,
    minimized: false,
    maximized: false,
    multiInstance: true,
  },
  'My Computer': {
    header: {
      icon: computer,
      title: 'My Computer',
    },
    component: MyComputer,
    defaultSize: {
      width: 660,
      height: 500,
    },
    defaultOffset: {
      x: 260,
      y: 50,
    },
    resizable: true,
    minimized: false,
    maximized: false,
    multiInstance: false,
  },
  Notepad: {
    header: {
      icon: notepad,
      title: 'Untitled - Notepad',
    },
    component: Notepad,
    defaultSize: {
      width: 660,
      height: 500,
    },
    defaultOffset: {
      x: 270,
      y: 60,
    },
    resizable: true,
    minimized: false,
    maximized: false,
    multiInstance: true,
  },
  Winamp: {
    header: {
      icon: winamp,
      title: 'Winamp',
      invisible: true,
    },
    component: Winamp,
    defaultSize: {
      width: 0,
      height: 0,
    },
    defaultOffset: {
      x: 0,
      y: 0,
    },
    resizable: false,
    minimized: false,
    maximized: false,
    multiInstance: false,
  },
  Paint: {
    header: {
      icon: paint,
      title: 'Untitled - Paint',
    },
    component: Paint,
    defaultSize: {
      width: 660,
      height: 500,
    },
    defaultOffset: {
      x: 280,
      y: 70,
    },
    resizable: true,
    minimized: false,
    maximized: false,
    multiInstance: true,
  },
  'Windows Media Player': {
    header: {
      icon: mediaPlayer,
      title: 'Windows Media Player',
    },
    component: MediaPlayer,
    defaultSize: {
      width: 520,
      height: 415,
    },
    defaultOffset: {
      x: 590,
      y: 990,
    },
    resizable: true,
    minimized: false,
    maximized: false,
    multiInstance: false,
    injectProps: { src: '/moe.mp4' },
  },
  Research: {
    header: {
      icon: researchIcon,
      title: 'Research Viewer',
    },
    component: Research,
    defaultSize: {
      width: Math.min(
        window.innerWidth - 48,
        Math.max(980, Math.round(window.innerWidth * 0.59)),
      ),
      height: Math.max(540, window.innerHeight - 30 - 48),
    },
    defaultOffset: {
      x: Math.max(
        12,
        Math.round(
          (window.innerWidth -
            Math.min(
              window.innerWidth - 48,
              Math.max(980, Math.round(window.innerWidth * 0.59)),
            )) /
            2,
        ),
      ),
      y: Math.max(
        12,
        Math.round(
          (window.innerHeight -
            30 -
            Math.max(540, window.innerHeight - 30 - 48)) /
            2,
        ),
      ),
    },
    mobileSize: {
      width: 350,
      height: 520,
    },
    mobileOffset: {
      x: 10,
      y: 15,
    },
    resizable: true,
    minimized: false,
    maximized: false,
    multiInstance: false,
  },
};

export {
  InternetExplorer,
  Minesweeper,
  ErrorBox,
  MyComputer,
  Notepad,
  Winamp,
  MediaPlayer,
  Research,
};

import React, { useState, useEffect, useRef } from 'react';
import styled from 'styled-components';
import { WindowDropDowns } from 'components';
import dropDownData from './dropDownData';

export default function MediaPlayer({
  onClose,
  onResize,
  src = '/moe.mp4',
  autoPlayOnClick = false,
  defaultMuted = false,
  loop = false,
  priority = false,
}) {
  const fileName = decodeURIComponent(
    String(src || '')
      .split('/')
      .pop()
      .split('?')[0],
  );
  const [playing, setPlaying] = useState(false);
  const [bitrateKbps, setBitrateKbps] = useState(null);
  const [volume, setVolume] = useState(70);
  const [muted, setMuted] = useState(defaultMuted);
  const containerRef = useRef(null);
  const nowPlayingRef = useRef(null);
  const videoRef = useRef(null);
  const seekTrackRef = useRef(null);
  const seekFillRef = useRef(null);
  const seekThumbRef = useRef(null);
  const volTrackRef = useRef(null);
  const statusTimeRef = useRef(null);
  const statusDurRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [volDragging, setVolDragging] = useState(false);

  function updateSeekDom(pct) {
    if (seekFillRef.current) seekFillRef.current.style.width = `${pct}%`;
    if (seekThumbRef.current) seekThumbRef.current.style.left = `calc(${pct}% - 7px)`;
  }

  useEffect(() => {
    updateSeekDom(0);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!autoPlayOnClick) return;
    function onFirstClick() {
      video.play().catch(() => {});
      document.removeEventListener('mousedown', onFirstClick, true);
    }
    document.addEventListener('mousedown', onFirstClick, true);
    return () => document.removeEventListener('mousedown', onFirstClick, true);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const fmtTime = (t) =>
      `${Math.floor(t / 60).toString().padStart(2, '0')}:${Math.floor(t % 60).toString().padStart(2, '0')}`;
    const onTimeUpdate = () => {
      updateSeekDom((video.currentTime / video.duration) * 100 || 0);
      if (statusTimeRef.current) statusTimeRef.current.textContent = fmtTime(video.currentTime);
    };
    const onLoadedMetadata = () => {
      if (statusDurRef.current) statusDurRef.current.textContent = `/ ${fmtTime(video.duration)}`;
      if (src && video.duration > 0) {
        fetch(src, { method: 'HEAD' })
          .then((res) => {
            const len = Number(res.headers.get('content-length'));
            if (len > 0 && video.duration > 0) {
              setBitrateKbps(Math.round((len * 8) / (video.duration * 1000)));
            }
          })
          .catch(() => {});
      }
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onEnded = () => {
      setPlaying(false);
      updateSeekDom(0);
    };
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('ended', onEnded);
    video.addEventListener('loadedmetadata', onLoadedMetadata);
    return () => {
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = volume / 100;
  }, [volume]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = muted;
  }, [muted]);

  useEffect(() => {
    if (!dragging) return;
    function onMouseMove(e) { seekTo(getSeekPercent(e.clientX)); }
    function onMouseUp() { setDragging(false); }
    function onTouchMove(e) { e.preventDefault(); seekTo(getSeekPercent(e.touches[0].clientX)); }
    function onTouchEnd() { setDragging(false); }
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [dragging]);

  function getSeekPercent(clientX) {
    const el = seekTrackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    return Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
  }

  function seekTo(pct) {
    const video = videoRef.current;
    if (video && video.duration) {
      video.currentTime = (pct / 100) * video.duration;
    }
    updateSeekDom(pct);
  }

  function onTrackMouseDown(e) {
    e.preventDefault();
    seekTo(getSeekPercent(e.clientX));
    setDragging(true);
  }

  function onTrackTouchStart(e) {
    e.preventDefault();
    seekTo(getSeekPercent(e.touches[0].clientX));
    setDragging(true);
  }

  function onClickOptionItem(item) {
    if (item === 'Exit') onClose();
  }

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (playing) {
      video.pause();
    } else {
      video.play();
    }
  }

  function stop() {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    video.currentTime = 0;
    updateSeekDom(0);
  }

  useEffect(() => {
    if (!volDragging) return;
    function onMouseMove(e) { setVolFromX(e.clientX); }
    function onMouseUp() { setVolDragging(false); }
    function onTouchMove(e) { e.preventDefault(); setVolFromX(e.touches[0].clientX); }
    function onTouchEnd() { setVolDragging(false); }
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [volDragging]);

  function setVolFromX(clientX) {
    const el = volTrackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
    setVolume(pct);
    setMuted(pct === 0);
  }

  function onVolTrackMouseDown(e) {
    e.preventDefault();
    setVolFromX(e.clientX);
    setVolDragging(true);
  }

  function onVolTrackTouchStart(e) {
    e.preventDefault();
    setVolFromX(e.touches[0].clientX);
    setVolDragging(true);
  }

  function seekBack() {
    const video = videoRef.current;
    if (video) video.currentTime = Math.max(0, video.currentTime - 10);
  }

  function seekForward() {
    const video = videoRef.current;
    if (video)
      video.currentTime = Math.min(video.duration || 0, video.currentTime + 10);
  }

  function fitToOriginalVideoSize() {
    const video = videoRef.current;
    if (!video || !onResize || !video.videoWidth || !video.videoHeight) return;
    const containerRect = containerRef.current?.getBoundingClientRect();
    const nowPlayingRect = nowPlayingRef.current?.getBoundingClientRect();
    const chromeW =
      containerRect && nowPlayingRect
        ? Math.round(containerRect.width - nowPlayingRect.width) + 6
        : 10;
    const chromeH =
      containerRect && nowPlayingRect
        ? Math.round(containerRect.height - nowPlayingRect.height) + 31
        : 152;

    const maxVideoW = Math.max(200, window.innerWidth - 16 - chromeW);
    const maxVideoH = Math.max(150, window.innerHeight - 46 - chromeH);
    const scale = Math.min(
      1,
      maxVideoW / video.videoWidth,
      maxVideoH / video.videoHeight,
    );

    onResize({
      width: Math.round(video.videoWidth * scale) + chromeW,
      height: Math.round(video.videoHeight * scale) + chromeH,
    });
  }

  const statusText = playing
    ? fileName
      ? bitrateKbps
        ? `Playing '${fileName}': ${bitrateKbps} K bits/second`
        : `Playing '${fileName}'`
      : 'Playing'
    : 'Paused';

  return (
    <Container ref={containerRef}>
      <MenuBar>
        <WindowDropDowns items={dropDownData} onClickItem={onClickOptionItem} />
      </MenuBar>
      <Body>
        <TopBar>
          <TopBarLeft />
          <TopBarRight>
            <TopDeadBtn $bg="/buttons/Bitmap1807.png" aria-hidden="true" />
            <TopFitBtn
              type="button"
              title="fit screen to original video size"
              aria-label="fit screen to original video size"
              onClick={fitToOriginalVideoSize}
            />
            <TopDeadBtn $bg="/buttons/Bitmap1812.png" aria-hidden="true" />
          </TopBarRight>
        </TopBar>
        <NowPlaying ref={nowPlayingRef}>
          <Video
            ref={videoRef}
            src={src}
            muted={muted}
            loop={loop}
            playsInline
            preload={priority ? 'auto' : 'metadata'}
            fetchPriority={priority ? 'high' : 'low'}
          />
        </NowPlaying>
        <StatusBar>
          <StatusLabel title={statusText}>
            <img
              key={playing ? 'playing' : 'paused'}
              src={playing ? '/Icons/playing.gif' : '/Icons/pause.gif'}
              alt=""
            />
            <StatusText>{statusText}</StatusText>
          </StatusLabel>
          <StatusTime>
            <span ref={statusTimeRef}>00:00</span>{' '}
            <span ref={statusDurRef}>/ 00:00</span>
          </StatusTime>
        </StatusBar>
        <Controls>
        <PlayPauseBtn
          title={playing ? 'Pause' : 'Play'}
          onClick={togglePlay}
          $playing={playing}
        />
        <StopBtn title="Stop" onClick={stop} />
        <ControlsRight>
          <SeekRow>
            <SeekBackBtn title="-10s" onClick={seekBack} />
            <SeekTrack ref={seekTrackRef} onMouseDown={onTrackMouseDown} onTouchStart={onTrackTouchStart}>
              <SeekFill ref={seekFillRef} />
              <SeekThumb ref={seekThumbRef} />
            </SeekTrack>
            <SeekFwdBtn title="+10s" onClick={seekForward} />
          </SeekRow>
          <BottomRow>
            <TransportGroup>
              <PrevBtn title="-10s" onClick={seekBack} />
              <NextBtn title="+10s" onClick={seekForward} />
            </TransportGroup>
            <VolumeGroup>
              <MuteBtn
                title={muted ? 'Unmute' : 'Mute'}
                onClick={() => setMuted((m) => !m)}
                $muted={muted}
              />
              <VolumeWrapper ref={volTrackRef} onMouseDown={onVolTrackMouseDown} onTouchStart={onVolTrackTouchStart}>
                <VolumeTrack>
                  <VolumeFill
                    style={{
                      width: muted || volume === 0 ? '0px' : `${4 + (volume / 100) * 33}px`,
                    }}
                  />
                </VolumeTrack>
                <VolumeThumb
                  style={{
                    left: `${4 + ((muted ? 0 : volume) / 100) * 33 - 7.5}px`,
                  }}
                />
              </VolumeWrapper>
            </VolumeGroup>
          </BottomRow>
        </ControlsRight>
        </Controls>
      </Body>
    </Container>
  );
}

const Container = styled.div`
  height: 100%;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  color: #fff;
  font-family: Tahoma, sans-serif;
  font-size: 11px;
`;

const MenuBar = styled.section`
  background: #ebe9d8;
  border-bottom: 1px solid #f8f6f5;
  flex-shrink: 0;
  height: 21px;
  position: relative;
  color: #040100;
`;

const Body = styled.div`
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow: hidden;
  background: #ebe9d8;
  padding: 2px;
`;

const TopBar = styled.div`
  display: flex;
  align-items: center;
  height: 13px;
  flex-shrink: 0;
  overflow: hidden;
`;

const TopBarLeft = styled.div`
  flex: 1;
  height: 13px;
  background: linear-gradient(
    to bottom,
    #d4d4d4 0%,
    #ffffff 8%,
    #ffffff 16%,
    #ececf5 25%,
    #d8d8e1 33%,
    #c8c8d1 42%,
    #b9b9c2 50%,
    #aeaeb6 58%,
    #a1a1a8 67%,
    #9c9ca3 75%,
    #ababB3 83%,
    #b5b5be 92%,
    #878792 100%
  );
`;

const TopBarRight = styled.div`
  width: 102px;
  height: 13px;
  flex-shrink: 0;
  background: url('/buttons/Bitmap1803.png') left top / 102px 13px no-repeat;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding-right: 10px;
  box-sizing: border-box;
`;

const TopDeadBtn = styled.span`
  width: 16px;
  height: 13px;
  flex-shrink: 0;
  background: url(${(p) => p.$bg}) center / 16px 13px no-repeat;
  pointer-events: none;
`;

const TopFitBtn = styled.button`
  width: 16px;
  height: 13px;
  flex-shrink: 0;
  border: none;
  padding: 0;
  cursor: pointer;
  background: url('/buttons/Bitmap1808.png') center / 16px 13px no-repeat;
  @media (hover: hover) {
    &:hover {
      background: url('/buttons/Bitmap1809.png') center / 16px 13px no-repeat;
    }
  }
  &:active {
    background: url('/buttons/Bitmap1810.png') center / 16px 13px no-repeat;
  }
`;

const NowPlaying = styled.div`
  flex: 1;
  background: #000;
  display: flex;
  overflow: hidden;
`;

/* ── STATUS BAR ── */
const StatusBar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  background: #000;
  border-top: 1px solid #c1c1c8;
  padding: 0px 10px;
  height: 18px;
  font-family: 'Segoe UI', Arial, sans-serif;
  font-size: 11px;
  font-weight: 300;
  letter-spacing: 0.015em;
  line-height: 1;
  color: #9bc2ff;
  flex-shrink: 0;
`;

const StatusLabel = styled.span`
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  flex: 1;
  img {
    width: 30px;
    height: 15px;
    object-fit: contain;
    flex-shrink: 0;
  }
`;

const StatusText = styled.span`
  color: inherit;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
`;

const StatusTime = styled.span`
  flex-shrink: 0;
  white-space: nowrap;
`;

const Video = styled.video`
  width: 100%;
  height: 100%;
  object-fit: contain;
`;

const Controls = styled.div`
  background: linear-gradient(
    to bottom,
    #99c6ff 0%,
    #91bcff 2%,
    #87b0ff 5%,
    #769bec 7%,
    #6b8cd2 10%,
    #6482c4 12%,
    #6280c0 14%,
    #6280c0 34%,
    #6079bc 48%,
    #5970b4 60%,
    #5365ad 70%,
    #4d5ca5 80%,
    #49529f 90%,
    #4b53a6 95%,
    #3b4088 100%
  );
  border-bottom: 1px solid #1a2a52;
  padding: 3px 6px;
  height: 46px;
  box-sizing: border-box;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 6px;
`;

const ControlsRight = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 1px;
`;


const SeekBackBtn = styled.button`
  width: 16px;
  height: 13px;
  flex-shrink: 0;
  border: none;
  background: url('/buttons/Bitmap1832.png') center / contain no-repeat;
  cursor: pointer;
  padding: 0;
  margin-right: 6px;
  @media (hover: hover) {
    &:hover {
      background: url('/buttons/Bitmap1834.png') center / contain no-repeat;
    }
  }
  &:active {
    background: url('/buttons/Bitmap1833.png') center / contain no-repeat;
  }
`;

const SeekFwdBtn = styled.button`
  width: 16px;
  height: 13px;
  flex-shrink: 0;
  border: none;
  background: url('/buttons/Bitmap1836.png') center / contain no-repeat;
  cursor: pointer;
  padding: 0;
  margin-left: 3px;
  @media (hover: hover) {
    &:hover {
      background: url('/buttons/Bitmap1838.png') center / contain no-repeat;
    }
  }
  &:active {
    background: url('/buttons/Bitmap1837.png') center / contain no-repeat;
  }
`;

const SeekRow = styled.div`
  display: flex;
  align-items: center;
  position: relative;
  top: 3px;
  margin-left: -8px;
`;

const SeekTrack = styled.div`
  flex: 1;
  height: 5px;
  border-radius: 2px;
  background: linear-gradient(to bottom, #2a4a8a 0%, #3a5faa 5%, #5580c8 30%, #7ba3dc 90%, #c8d8f0 100%);
  position: relative;
  cursor: pointer;
  align-self: center;
  overflow: visible;
`;

const SeekFill = styled.div`
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  background: #55c166;
  border-radius: 2px;
  pointer-events: none;
`;

const SeekThumb = styled.div`
  position: absolute;
  top: 50%;
  transform: translateY(-50%) rotate(90deg);
  width: 14px;
  height: 10px;
  background: url('/buttons/Bitmap2242.png') center / contain no-repeat;
  cursor: grab;
  @media (hover: hover) {
    &:hover {
      background: url('/buttons/Bitmap2241.png') center / contain no-repeat;
    }
  }
  &:active {
    cursor: grabbing;
  }
`;

const BottomRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 14px;
  position: relative;
  top: 3px;
`;

const TransportGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 0px;
  margin-left: -5px;
`;

const PlayPauseBtn = styled.button`
  width: 32px;
  height: 35px;
  flex-shrink: 0;
  border: none;
  margin-left: -6px;
  background: url(${(p) =>
      p.$playing
        ? '/buttons/Bitmap1818_pause.png'
        : '/buttons/Bitmap1815.png'})
    center / contain no-repeat;
  cursor: pointer;
  padding: 0;
  @media (hover: hover) {
    &:hover {
      background: url(${(p) =>
          p.$playing
            ? '/buttons/Bitmap1818_pause_press.png'
            : '/buttons/Bitmap1816_play_pressed.png'})
        center / contain no-repeat;
    }
  }
`;

const StopBtn = styled.button`
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  border: none;
  background: url('/buttons/Bitmap1821.png') center / contain no-repeat;
  cursor: pointer;
  padding: 0;
  margin-left: -8px;
  margin-top: 7px;
  @media (hover: hover) {
    &:hover {
      background: url('/buttons/Bitmap1822.png') center / contain no-repeat;
    }
  }
`;

const NextBtn = styled.button`
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  border: none;
  background: url('/buttons/Bitmap1825_right.png') center / contain no-repeat;
  cursor: pointer;
  padding: 0;
  @media (hover: hover) {
    &:hover {
      background: url('/buttons/Bitmap1827_right.png') center / contain no-repeat;
    }
  }
`;

const PrevBtn = styled.button`
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  border: none;
  background: url('/buttons/Bitmap1825_left.png') center / contain no-repeat;
  cursor: pointer;
  padding: 0;
  @media (hover: hover) {
    &:hover {
      background: url('/buttons/Bitmap1827.png') center / contain no-repeat;
    }
  }
`;


const VolumeGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 1px;
`;

const MuteBtn = styled.button`
  width: 20px;
  height: 17px;
  flex-shrink: 0;
  border: none;
  background: url(${(p) => (p.$muted ? '/buttons/Bitmap1842.png' : '/buttons/Bitmap1840.png')}) center / 100% 100% no-repeat;
  cursor: pointer;
  padding: 0;
  @media (hover: hover) {
    &:hover {
      background: url(${(p) => (p.$muted ? '/buttons/Bitmap1842.png' : '/buttons/Bitmap1841.png')}) center / 100% 100% no-repeat;
    }
  }
`;

const VolumeWrapper = styled.div`
  width: 41px;
  height: 15px;
  position: relative;
  cursor: pointer;
  align-self: center;
  overflow: visible;
  margin-top: 0px;
`;

const VolumeTrack = styled.div`
  position: absolute;
  inset: 0;
  background: url('/buttons/Bitmap1843.png') left center / 41px 15px no-repeat;
  overflow: hidden;
`;

const VolumeFill = styled.div`
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  background: url('/buttons/Bitmap1844.png') left center / 41px 15px no-repeat;
  pointer-events: none;
`;

const VolumeThumb = styled.div`
  position: absolute;
  top: 50%;
  transform: translateY(-50%) rotate(90deg);
  width: 15px;
  height: 11px;
  background: url('/buttons/Bitmap2242.png') center / contain no-repeat;
  cursor: grab;
  @media (hover: hover) {
    &:hover {
      background: url('/buttons/Bitmap2241.png') center / contain no-repeat;
    }
  }
  &:active {
    cursor: grabbing;
  }
`;

import { PixiComponent } from '@pixi/react';
import * as PIXI from 'pixi.js';

type Props = {
  mapWidthTiles: number;
  mapHeightTiles: number;
  tileDim: number;
  onOpen: () => void;
};

// Imperative PIXI sprite — created the same way PixiStaticMap creates tiles,
// so it lives in viewport world-space and pans/zooms exactly like map assets.
export const UtopiaPortalSprite = PixiComponent<Props, PIXI.Sprite>('UtopiaPortalSprite', {
  create(props) {
    const SIZE = 720;
    const centerX = (props.mapWidthTiles * props.tileDim) / 2;
    const centerY = (props.mapHeightTiles * props.tileDim) / 2;

    const texture = PIXI.Texture.from('/assets/utopia-portal.png');
    const sprite = new PIXI.Sprite(texture);
    sprite.width = SIZE;
    sprite.height = SIZE;
    sprite.anchor.set(0.5, 0.5);
    sprite.x = centerX;
    sprite.y = centerY;
    sprite.eventMode = 'static';
    sprite.cursor = 'pointer';
    sprite.on('pointerdown', (e: PIXI.FederatedPointerEvent) => {
      e.stopPropagation();
      props.onOpen();
    });

    return sprite;
  },

  applyProps(instance, oldProps: Props, newProps: Props) {
    if (
      oldProps.mapWidthTiles !== newProps.mapWidthTiles ||
      oldProps.mapHeightTiles !== newProps.mapHeightTiles ||
      oldProps.tileDim !== newProps.tileDim
    ) {
      instance.x = (newProps.mapWidthTiles * newProps.tileDim) / 2;
      instance.y = (newProps.mapHeightTiles * newProps.tileDim) / 2;
    }
    if (oldProps.onOpen !== newProps.onOpen) {
      instance.removeAllListeners('pointerdown');
      instance.on('pointerdown', (e: PIXI.FederatedPointerEvent) => {
        e.stopPropagation();
        newProps.onOpen();
      });
    }
  },
});

/* This file draws the title screen's canvas scene.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */
/* v8 ignore file -- Title canvas appearance is verified visually. @preserve */

import { assertNonNullable } from 'decent-portal';
import { PageWriter } from '@/book';
import { findTopmostControlAtPoint } from '@/canvasControls';
import { clamp } from '@/common/numberUtil';
import { rand } from '@/common/randUtil';
import { ImageSet } from '@/imageLoading';
import { createBodyCanvasLayout, createBodyPose, createDefaultCharacterBody, createVisualBodyLayout,
  getResolvedBodyPart, getViewerArmPartKind, replaceHeadImage, sampleWalkPose, transformBodyPoint } from '@/game/characterBody';
import { drawCharacterBody } from '@/game/drawing/characters/characterBodyDrawUtil';
import Point from '@/game/types/Point';
import Rect from '@/game/types/Rect';
import { createCloudMotion, updateCloudMotion } from './cloudMotion';
import { ARM_LAUNCH_LOWER_MSECS, ARM_LAUNCH_RAISE_MSECS, createFrederickMotion, getFrederickPosition,
  startFrederickLaunch, updateFrederickMotion } from './frederickMotion';
import { createFuriaState, drawFuria, getPerchTarget, isFuriaHovered, updateFuria } from './furiaDrawUtil';
import { updateFuriaLaunch, updateFuriaPerch } from './furiaPerchMotion';
import { CASTLE_URL, CLOUD_URLS, FREDERICK_HEAD_URL, FURIA_FLYING_URL, FURIA_PERCHING_URL } from './titleImageUrls';
import { drawTitleText } from './titleTextDrawUtil';
import type FuriaState from './types/FuriaState';

const SKY_TOP_COLOR = "#882288";
const SKY_BOTTOM_COLOR = '#eaa77d';
const CASTLE_TOP_CHR = .5;
const CASTLE_HEIGHT_CHR = .5;
const MENU_TOP_PERCENT = 18;
const CLOUD_1_HEIGHT_CHR = .11;
const CLOUD_2_HEIGHT_CHR = .22;
const CLOUD_3_HEIGHT_CHR = .27;
const CLOUD_4_HEIGHT_CHR = .13;
const CLOUD_5_HEIGHT_CHR = .17;
const CLOUD_6_HEIGHT_CHR = .22;
const CLOUD_HEIGHTS_CHR = [CLOUD_1_HEIGHT_CHR, CLOUD_2_HEIGHT_CHR, CLOUD_3_HEIGHT_CHR,
  CLOUD_4_HEIGHT_CHR, CLOUD_5_HEIGHT_CHR, CLOUD_6_HEIGHT_CHR];
const CLOUD_TOPS_CHR = [.4, .5, .6, .6, .75, .75];
const FREDERICK_HEAD_WIDTH_RATIO = .3;
const FREDERICK_FEET_DEPTH_RATIO = .075;
const FREDERICK_ARM_CLOCKWISE_ADJUSTMENT = Math.PI / 12;
const FREDERICK_ARM_ANGLE = -Math.PI * .56 + FREDERICK_ARM_CLOCKWISE_ADJUSTMENT;
const FREDERICK_ARM_RAMP_MSECS = 220;
const FREDERICK_ARM_LAUNCH_ANGLE = FREDERICK_ARM_ANGLE - Math.PI / 12;
const FREDERICK_HEAD_MAX_ANGLE = Math.PI / 4;
const FREDERICK_HEAD_SPEED_RADIANS_PER_SECOND = 1.5;
const MAX_CHARACTER_FRAME_SECONDS = .1;
const frederickBody = replaceHeadImage(createDefaultCharacterBody(), FREDERICK_HEAD_URL);

let clouds:ReturnType<typeof _placeClouds>|null = null;
let frederick = createFrederickMotion();
let frederickHeadPitch = 0;
let furia:FuriaState|null = null;
let lastFrameTimestamp:number|null = null;
let menuHitAreas:{ canvas:HTMLCanvasElement; rows:{ index:number; rect:Rect; isVisible:boolean }[] }|null = null;

function _drawSky(context:CanvasRenderingContext2D):void {
  const { width, height } = context.canvas;
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, SKY_TOP_COLOR);
  sky.addColorStop(1, SKY_BOTTOM_COLOR);
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);
}

function _getCastleRect(context:CanvasRenderingContext2D, image:ImageBitmap):Rect {
  const { width, height } = context.canvas;
  const castleHeight = height * CASTLE_HEIGHT_CHR;
  const castleWidth = castleHeight * image.width / image.height;
  return { x:(width - castleWidth) / 2, y:height * CASTLE_TOP_CHR, width:castleWidth, height:castleHeight };
}

function _getFrederickLayout(castle:Rect) {
  const { action, facingDirection, elapsed, duration } = frederick;
  const pose = createBodyPose(frederickBody, 'standing', facingDirection);
  const scale = castle.width * FREDERICK_HEAD_WIDTH_RATIO / getResolvedBodyPart(pose, 'head').part.width;
  const position = getFrederickPosition(frederick);
  const base = createBodyCanvasLayout(pose, [castle.x + castle.width * position,
    castle.y + castle.height * FREDERICK_FEET_DEPTH_RATIO], { scaleX:scale, scaleY:scale }, facingDirection);
  const armAngle = action !== 'launching' ? FREDERICK_ARM_ANGLE * Math.min(1, elapsed / FREDERICK_ARM_RAMP_MSECS)
    : elapsed < ARM_LAUNCH_RAISE_MSECS ? FREDERICK_ARM_ANGLE
      + (FREDERICK_ARM_LAUNCH_ANGLE - FREDERICK_ARM_ANGLE) * elapsed / ARM_LAUNCH_RAISE_MSECS
    : FREDERICK_ARM_LAUNCH_ANGLE * (duration - elapsed) / ARM_LAUNCH_LOWER_MSECS;
  return action === 'walk' ? createVisualBodyLayout(base, sampleWalkPose(elapsed, duration), facingDirection)
    : action === 'holdArm' || action === 'launching' ? createVisualBodyLayout(base, [{ transformType:'rotate',
      spriteKind:getViewerArmPartKind({ rootBodyPart:frederickBody, facingDirection }, 'viewerFrontArm'),
      rotateRadians:armAngle }], facingDirection) : base;
}

function _updateFrederickHeadAngle(head:ReturnType<typeof _getFrederickLayout>['head'],
  birdX:number, birdY:number, elapsedSeconds:number):number {
  const facingSign = frederick.facingDirection === 'right' ? 1 : -1;
  const forwardDistance = (birdX - head.centerX) * facingSign;
  const target = forwardDistance <= 0 ? 0 : clamp(
    Math.atan2(birdY - head.centerY, forwardDistance), -FREDERICK_HEAD_MAX_ANGLE, FREDERICK_HEAD_MAX_ANGLE);
  const maxStep = FREDERICK_HEAD_SPEED_RADIANS_PER_SECOND * elapsedSeconds;
  const easedStep = (target - frederickHeadPitch) * (1 - Math.exp(-maxStep / FREDERICK_HEAD_MAX_ANGLE));
  frederickHeadPitch += clamp(easedStep, -maxStep, maxStep);
  return frederickHeadPitch * facingSign;
}

type TitleMenuItems = readonly { label:string }[];

function _drawMenu(context:CanvasRenderingContext2D, imageSet:ImageSet, castleRect:Rect,
  menuItems:TitleMenuItems, selectedMenuIndex:number):void {
  const writer = new PageWriter(castleRect, imageSet, context);
  writer.setFontSize('xl');
  writer.jump(0, MENU_TOP_PERCENT);
  const height = castleRect.height * writer.getLineHeight() / 100;
  const rows = menuItems.map(({ label }, index) => {
    const y = castleRect.y + castleRect.height * writer.getCursorYPercent() / 100;
    writer.addTextLine(label, 'center', index === selectedMenuIndex ? 'yellow' : 'white');
    return { index, isVisible:true, rect:{ x:castleRect.x, y, width:castleRect.width, height } };
  });
  menuHitAreas = { canvas:context.canvas, rows };
}

function _placePair(first:Rect, second:Rect, widthChr:number):void {
  const spareWidth = widthChr - first.width - second.width;
  if (spareWidth < 0) return;
  const [left, right] = rand() < .5 ? [first, second] : [second, first];
  const firstOffset = rand() * spareWidth;
  const secondOffset = rand() * spareWidth;
  left.x = Math.min(firstOffset, secondOffset);
  right.x = left.width + Math.max(firstOffset, secondOffset);
}

function _placeClouds(imageSet:ImageSet, widthChr:number) {
  const clouds = CLOUD_URLS.map((url, index) => {
    const asset = imageSet.findImage(url);
    assertNonNullable(asset);
    const { image } = asset;
    const height = CLOUD_HEIGHTS_CHR[index];
    const width = height * image.width / image.height;
    const slack = widthChr - width;
    return { image, rect:{ x:slack < 0 ? slack / 2 : rand() * slack, y:CLOUD_TOPS_CHR[index], width, height } };
  });
  _placePair(clouds[2].rect, clouds[3].rect, widthChr);
  _placePair(clouds[4].rect, clouds[5].rect, widthChr);
  return clouds.map(({ image, rect }) => ({ image, motion:createCloudMotion(rect) }));
}

function _getCanvasPoint(canvas:HTMLCanvasElement, pointerClient:Point|null):Point|null {
  if (!pointerClient) return null;
  const bounds = canvas.getBoundingClientRect();
  const [clientX, clientY] = pointerClient;
  if (clientX < bounds.left || clientX >= bounds.right || clientY < bounds.top || clientY >= bounds.bottom) return null;
  return [(clientX - bounds.left) / bounds.width * canvas.width, (clientY - bounds.top) / bounds.height * canvas.height];
}

export function findTitleMenuIndex(pointerClient:Point):number|null {
  if (!menuHitAreas) return null;
  const point = _getCanvasPoint(menuHitAreas.canvas, pointerClient);
  return point ? findTopmostControlAtPoint(menuHitAreas.rows, ...point)?.index ?? null : null;
}

function _drawCloudLayer(context:CanvasRenderingContext2D, clouds:ReturnType<typeof _placeClouds>, firstIndex:number):void {
  const scale = context.canvas.height;
  for (let index = firstIndex; index < clouds.length; index += 2) {
    const { image, motion } = clouds[index];
    if (motion.returnSeconds > 0) continue;
    const { rect } = motion;
    context.drawImage(image, rect.x * scale, rect.y * scale, rect.width * scale, rect.height * scale);
  }
}

function _drawVersionLabel(context:CanvasRenderingContext2D, label:string|null):void {
  if (!label) return;
  context.save();
  context.font = '14px sans-serif';
  context.textAlign = 'left';
  context.textBaseline = 'bottom';
  context.fillStyle = '#fff0e6';
  context.shadowColor = '#39252b';
  context.shadowBlur = 4;
  context.fillText(label, 12, context.canvas.height - 10);
  context.restore();
}

export function resetTitleScene():void {
  clouds = null;
  frederick = createFrederickMotion();
  frederickHeadPitch = 0;
  furia = null;
  lastFrameTimestamp = null;
  menuHitAreas = null;
}

export function drawTitleScene(context:CanvasRenderingContext2D, imageSet:ImageSet|null,
  timestamp:number|null, pointerClient:Point|null, menuItems:TitleMenuItems, selectedMenuIndex:number,
  versionLabel:string|null):void {
  // Paint the sky even while the artwork is loading.
  _drawSky(context);
  const canvas = context.canvas;
  const { width, height } = canvas;
  if (!imageSet || !width || !height) return;

  const widthChr = width / height;
  clouds ??= _placeClouds(imageSet, widthChr);
  furia ??= createFuriaState();
  const furiaFlying = imageSet.findImage(FURIA_FLYING_URL);
  assertNonNullable(furiaFlying);
  const castle = imageSet.findImage(CASTLE_URL);
  assertNonNullable(castle);
  const castleRect = _getCastleRect(context, castle.image);

  // Advance character and cloud motion, including pointer reactions.
  let characterFrameMsecs = 0;
  if (timestamp !== null) {
    const elapsedSeconds = (timestamp - (lastFrameTimestamp ?? timestamp)) / 1000;
    const characterFrameSeconds = Math.min(elapsedSeconds, MAX_CHARACTER_FRAME_SECONDS);
    characterFrameMsecs = characterFrameSeconds * 1000;
    const point = _getCanvasPoint(canvas, pointerClient);
    furia = updateFuria(furia, characterFrameSeconds, widthChr,
      point !== null && isFuriaHovered(canvas, furiaFlying.image, furia, point));
    updateFrederickMotion(frederick, characterFrameMsecs, furia, widthChr,
      { xChr:castleRect.x / height, topChr:castleRect.y / height, widthChr:castleRect.width / height });
    const pointerChr:Point|null = point ? [point[0] / height, point[1] / height] : null;
    for (const { motion } of clouds) updateCloudMotion(motion, elapsedSeconds, widthChr, pointerChr);
  }
  lastFrameTimestamp = timestamp;

  // Resolve Furia's launch and perch against Frederick's current pose.
  const layout = _getFrederickLayout(castleRect);
  if (furia.action === 'launching') {
    furia = updateFuriaLaunch(furia, characterFrameMsecs,
      (layout.head.centerY - layout.head.radius) / height, frederick.facingDirection);
  }
  const usesPerchingSheet = frederick.action === 'holdArm' || furia.action === 'launching';
  const furiaAsset = usesPerchingSheet ? imageSet.findImage(FURIA_PERCHING_URL) : furiaFlying;
  assertNonNullable(furiaAsset);
  if (frederick.action === 'holdArm') {
    const arm = getViewerArmPartKind({ rootBodyPart:frederickBody, facingDirection:frederick.facingDirection }, 'viewerFrontArm');
    const hand = getResolvedBodyPart(layout.parts, arm === 'nearArm' ? 'nearHand' : 'farHand');
    const target = getPerchTarget(canvas, furiaAsset.image, furia, transformBodyPoint(hand.transform, [0, 0]));
    furia = updateFuriaPerch(furia, characterFrameMsecs, target);
    if (furia.action === 'launching') startFrederickLaunch(frederick);
  }

  // Aim Frederick's head at Furia after her position has been resolved.
  const headAngle = _updateFrederickHeadAngle(layout.head, furia.xCwr * width, furia.yChr * height, characterFrameMsecs / 1000);
  const trackingLayout = createVisualBodyLayout(layout,
    [{ spriteKind:'head', transformType:'rotate', rotateRadians:headAngle }], frederick.facingDirection);

  // Paint back to front, keeping the version label above the foreground clouds.
  drawTitleText(context, timestamp ?? 0);
  _drawCloudLayer(context, clouds, 0);
  drawCharacterBody(trackingLayout.parts, frederick.facingDirection, imageSet, 2, context);
  context.drawImage(castle.image, castleRect.x, castleRect.y, castleRect.width, castleRect.height);
  _drawMenu(context, imageSet, castleRect, menuItems, selectedMenuIndex);
  drawFuria(context, furiaAsset.image, furia);
  _drawCloudLayer(context, clouds, 1);
  _drawVersionLabel(context, versionLabel);
}
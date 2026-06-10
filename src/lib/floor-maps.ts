// フロアマップ上の教室の位置（800x600 の平面図画像に対する座標）
// 教室番号をキーにすることで、DB の ID 採番に依存しない。

export interface RoomRect {
  room: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export const FLOOR_MAPS: Record<number, { image: string; rects: RoomRect[] }> =
  {
    1: {
      image: "/floors/floor1.png",
      rects: [
        { room: "C101", x: 82, y: 319, w: 66, h: 82 },
        { room: "C104", x: 275, y: 104, w: 68, h: 46 },
        { room: "C105", x: 378, y: 198, w: 64, h: 82 },
        { room: "C106", x: 378, y: 282, w: 64, h: 119 },
      ],
    },
    2: {
      image: "/floors/floor2.png",
      rects: [
        { room: "C202", x: 110, y: 141, w: 83, h: 179 },
        { room: "C203", x: 214, y: 52, w: 122, h: 56 },
        { room: "C204", x: 336, y: 52, w: 92, h: 56 },
        { room: "C205", x: 469, y: 170, w: 83, h: 104 },
        { room: "C208", x: 469, y: 275, w: 83, h: 150 },
      ],
    },
    3: {
      image: "/floors/floor3.png",
      rects: [
        { room: "C301", x: 80, y: 356, w: 87, h: 109 },
        { room: "C302", x: 80, y: 168, w: 87, h: 187 },
        { room: "C303", x: 190, y: 76, w: 126, h: 58 },
        { room: "C304", x: 318, y: 76, w: 94, h: 58 },
        { room: "C305", x: 455, y: 199, w: 87, h: 108 },
        { room: "C306", x: 455, y: 309, w: 87, h: 156 },
        { room: "C307", x: 198, y: 505, w: 159, h: 72 },
        { room: "C308", x: 358, y: 505, w: 165, h: 72 },
      ],
    },
    4: {
      image: "/floors/floor4.png",
      rects: [
        { room: "C401", x: 196, y: 327, w: 83, h: 104 },
        { room: "C402", x: 196, y: 146, w: 83, h: 180 },
        { room: "C403", x: 301, y: 57, w: 121, h: 56 },
        { room: "C404", x: 424, y: 57, w: 90, h: 56 },
        { room: "C405", x: 555, y: 175, w: 83, h: 105 },
        { room: "C406", x: 555, y: 281, w: 83, h: 150 },
        { room: "C407", x: 493, y: 470, w: 128, h: 69 },
        { room: "C408", x: 398, y: 432, w: 94, h: 107 },
        { room: "C409", x: 310, y: 432, w: 86, h: 107 },
      ],
    },
  };

export const FLOORS = [1, 2, 3, 4] as const;

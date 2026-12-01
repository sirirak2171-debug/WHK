export type SchoolZone = 'overview' | 'front' | 'center' | 'left' | 'right' | 'back';

export interface SchoolLocation {
  id: string;
  name: string;
  shortName: string;
  zone: SchoolZone;
  zoneLabel: string;
  description: string;
  highlights: string[];
  /** World position of the floating 3D Thai label above the building */
  labelPos: [number, number, number];
  /** Ideal camera position when focusing on this location */
  cameraPos: [number, number, number];
  /** OrbitControls target when focusing on this location */
  cameraTarget: [number, number, number];
  /** Accent hex color for the floating marker badge */
  badgeColor: string;
  /** Icon key for the UI menu and floating marker */
  icon:
    | 'compass'
    | 'sign'
    | 'gate'
    | 'road'
    | 'lawn'
    | 'flag'
    | 'office'
    | 'canteen'
    | 'kindergarten'
    | 'upper'
    | 'lower'
    | 'boxing'
    | 'temple';
  /** Whether this location has a floating 3D label above it */
  showFloatingLabel: boolean;
}

export const ZONE_LABELS: Record<SchoolZone, string> = {
  overview: 'มุมมองหลัก',
  front: 'ด้านหน้า (ทิศใต้)',
  center: 'โซนกลาง',
  left: 'โซนซ้าย (ทิศตะวันตก)',
  right: 'โซนขวา (ทิศตะวันออก)',
  back: 'โซนด้านหลัง (ทิศเหนือ)',
};

export const SCHOOL_LOCATIONS: SchoolLocation[] = [
  {
    id: 'overview',
    name: 'ภาพรวมโรงเรียนวัดห้วยคู',
    shortName: 'ภาพรวมทั้งหมด',
    zone: 'overview',
    zoneLabel: 'มุมมองมุมสูง',
    description:
      'แผนที่จำลอง 3 มิติ โรงเรียนวัดห้วยคู สพป.สงขลา เขต 3 พร้อมวัดห้วยคูและบริเวณโดยรอบ',
    highlights: ['หมุนดูได้ 360 องศา', 'คลิกป้ายชื่อเหนืออาคารเพื่อซูม', 'ปรับเวลากลางวัน-กลางคืนได้'],
    labelPos: [0, 12, 0],
    cameraPos: [0, 48, 72],
    cameraTarget: [0, 0, -2],
    badgeColor: '#2563EB',
    icon: 'compass',
    showFloatingLabel: false,
  },
  {
    id: 'school-sign',
    name: 'ป้ายชื่อโรงเรียน & ประตูทางเข้า',
    shortName: 'ประตูทางเข้า (ซ้าย)',
    zone: 'front',
    zoneLabel: 'ด้านหน้า (ทิศใต้)',
    description:
      'ประตูทางเข้าด้านซ้ายและป้ายไม้สักทองชื่อ "โรงเรียนวัดห้วยคู สพป.สงขลา เขต 3" บริเวณริมถนนหน้าโรงเรียน',
    highlights: ['ประตูทางเข้าฝั่งซ้าย', 'ป้ายชื่อโรงเรียนด้านหน้า', 'ถนนคอนกรีตเข้าสู่โซนอาคารเรียน'],
    labelPos: [-21, 6.2, 28.5],
    cameraPos: [-16, 12, 48],
    cameraTarget: [-19, 2, 27],
    badgeColor: '#0284C7',
    icon: 'sign',
    showFloatingLabel: true,
  },
  {
    id: 'exit-gate',
    name: 'ประตูทางออก (ด้านขวา)',
    shortName: 'ประตูทางออก (ขวา)',
    zone: 'front',
    zoneLabel: 'ด้านหน้า (ทิศใต้)',
    description:
      'ประตูทางออกฝั่งขวาเชื่อมต่อถนนหน้าโรงเรียน อยู่ระหว่างแนวสนามหญ้ากลางและเขตวัดห้วยคู',
    highlights: ['ประตูทางออกฝั่งขวา', 'เชื่อมต่อถนนหน้าโรงเรียน', 'ต้นปาล์มประดับตลอดแนวรั้ว'],
    labelPos: [17, 5.8, 34],
    cameraPos: [20, 12, 52],
    cameraTarget: [17, 1.8, 32],
    badgeColor: '#0D9488',
    icon: 'gate',
    showFloatingLabel: true,
  },
  {
    id: 'front-road',
    name: 'ถนนหน้าโรงเรียน',
    shortName: 'ถนนหน้าโรงเรียน',
    zone: 'front',
    zoneLabel: 'ด้านหน้า (ทิศใต้)',
    description:
      'ถนนลาดยางหน้าโรงเรียนทอดยาวแนวทิศใต้ พร้อมเสาไฟส่องสว่างที่จะเปิดไฟอัตโนมัติในเวลากลางคืน',
    highlights: ['ถนนสองเลนเส้นแบ่งสีเหลือง', 'แนวต้นปาล์มริมรั้วโรงเรียน', 'ไฟถนนส่องสว่างยามค่ำคืน'],
    labelPos: [-2, 4.6, 35.5],
    cameraPos: [-6, 15, 58],
    cameraTarget: [-2, 0.5, 32],
    badgeColor: '#1D4ED8',
    icon: 'road',
    showFloatingLabel: true,
  },
  {
    id: 'lawn',
    name: 'สนามหญ้ากลางโรงเรียน',
    shortName: 'สนามหญ้า',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    description:
      'สนามหญ้าสีเขียวกว้างขวางใจกลางโรงเรียน สำหรับกิจกรรมกลางแจ้ง กีฬาสี และออกกำลังกาย',
    highlights: ['ลานสนามหญ้าขนาดใหญ่', 'ล้อมรอบด้วยแนวต้นไม้พุ่ม', 'ติดลานเสาธงและถนนภายใน'],
    labelPos: [0, 4.8, 11.5],
    cameraPos: [0, 22, 34],
    cameraTarget: [0, 0.5, 11.5],
    badgeColor: '#16A34A',
    icon: 'lawn',
    showFloatingLabel: true,
  },
  {
    id: 'flagpole',
    name: 'เสาธงชาติและลานกิจกรรม',
    shortName: 'เสาธงชาติ',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    description:
      'เสาธงชาติไทยตั้งตระหง่านบนแท่นวงกลมล้อมด้วยพุ่มไม้ดอกด้านหน้าอาคารสำนักงาน',
    highlights: ['ธงไตรรงค์โบกสะบัด', 'ลานกระเบื้องหน้าเสาธง', 'จุดรวมพลกิจกรรมหน้าเสาธง'],
    labelPos: [0, 12.2, -9.5],
    cameraPos: [10, 14, 7],
    cameraTarget: [0, 4.5, -9.5],
    badgeColor: '#EC4899',
    icon: 'flag',
    showFloatingLabel: true,
  },
  {
    id: 'canteen',
    name: 'อาคารโรงอาหาร',
    shortName: 'โรงอาหาร',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    description:
      'อาคารโรงอาหารหลังคาสีฟ้าแบบเปิดโล่ง พร้อมโต๊ะรับประทานอาหารและโคมไฟสว่างไสวในยามค่ำคืน',
    highlights: ['หลังคาจั่วสีฟ้าสดใส', 'โต๊ะ-ม้านั่งรับประทานอาหาร', 'โคมไฟส่องสว่างภายในอาคาร'],
    labelPos: [-21, 8.2, -19.5],
    cameraPos: [-22, 14, 1],
    cameraTarget: [-21, 2.2, -19.5],
    badgeColor: '#E11D48',
    icon: 'canteen',
    showFloatingLabel: true,
  },
  {
    id: 'office',
    name: 'อาคารสำนักงาน',
    shortName: 'อาคารสำนักงาน',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    description:
      'อาคารอำนวยการและสำนักงานตั้งอยู่ใจกลางแถวเหนือหลังเสาธงชาติ โดดเด่นด้วยมุขหน้าบันสีฟ้า',
    highlights: ['ศูนย์กลางบริหารงานโรงเรียน', 'มุขทางเข้าด้านหน้าเสาธง', 'หน้าต่างส่องแสงอบอุ่นยามค่ำ'],
    labelPos: [0, 8.8, -19.5],
    cameraPos: [0, 14, 1],
    cameraTarget: [0, 2.5, -19.5],
    badgeColor: '#2563EB',
    icon: 'office',
    showFloatingLabel: true,
  },
  {
    id: 'kindergarten',
    name: 'อาคารอนุบาล (หลังคาสีฟ้า)',
    shortName: 'อาคารอนุบาล',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    description:
      'อาคารเรียนระดับปฐมวัยหลังคาสีฟ้าสดใส โทนสีน่ารัก พร้อมลานเครื่องเล่นขนาดเล็กด้านข้าง',
    highlights: ['หลังคาปั้นหยาสีฟ้าสดใส', 'หน้าต่างตกแต่งสีพาสเทล', 'เครื่องเล่นเด็กน่ารักข้างอาคาร'],
    labelPos: [19.5, 8.0, -19.5],
    cameraPos: [21, 13, 0],
    cameraTarget: [19.5, 2.2, -19.5],
    badgeColor: '#0EA5E9',
    icon: 'kindergarten',
    showFloatingLabel: true,
  },
  {
    id: 'upper-primary',
    name: 'อาคารเรียน ป.ปลาย',
    shortName: 'อาคารเรียน ป.ปลาย',
    zone: 'left',
    zoneLabel: 'โซนซ้าย (ทิศตะวันตก)',
    description:
      'อาคารเรียนชั้นประถมศึกษาตอนปลาย ทอดยาวตามแนวทิศเหนือ-ใต้ฝั่งซ้ายของโรงเรียนติดทางเข้า',
    highlights: ['อาคารเรียนยาวตลอดแนวฝั่งซ้าย', 'ระเบียงทางเดินหันสู่สนามกลาง', 'ห้องเรียนสว่างไสวในตอนกลางคืน'],
    labelPos: [-34, 8.8, 6],
    cameraPos: [-13, 18, 20],
    cameraTarget: [-34, 2.5, 6],
    badgeColor: '#1D4ED8',
    icon: 'upper',
    showFloatingLabel: true,
  },
  {
    id: 'lower-primary',
    name: 'อาคารเรียน ป.ต้น',
    shortName: 'อาคารเรียน ป.ต้น',
    zone: 'back',
    zoneLabel: 'โซนด้านหลัง (ทิศเหนือ)',
    description:
      'อาคารเรียนชั้นประถมศึกษาตอนต้น ตั้งอยู่โซนด้านหลังฝั่งขวา (ทิศเหนือ) ท่ามกลางร่มเงาต้นไม้สีเขียว',
    highlights: ['อาคารเรียนหลังคาสีฟ้าแนวเหนือ-ใต้', 'ขยับขึ้นโซนด้านหลังทิศเหนือ', 'ระเบียงหน้าห้องเรียนหันฝั่งตะวันตก'],
    labelPos: [31, 8.6, -32],
    cameraPos: [11, 18, -16],
    cameraTarget: [31, 2.5, -32],
    badgeColor: '#0369A1',
    icon: 'lower',
    showFloatingLabel: true,
  },
  {
    id: 'restroom',
    name: 'ห้องน้ำนักเรียน',
    shortName: 'ห้องน้ำ',
    zone: 'right',
    zoneLabel: 'ทิศใต้ของอาคารเรียน ป.ต้น',
    description:
      'อาคารห้องน้ำแยกชาย-หญิง ตั้งอยู่ทางทิศใต้ของอาคารเรียน ป.ต้น สะดวกต่อการเข้าถึงจากโซนอนุบาลและลานกลาง',
    highlights: ['แยกฝั่งชาย-หญิงชัดเจน', 'ตั้งอยู่ทิศใต้ของอาคารเรียน ป.ต้น', 'มีไฟส่องสว่างหน้าอาคารตอนกลางคืน'],
    labelPos: [32.5, 6.2, -11.5],
    cameraPos: [16, 12, -2],
    cameraTarget: [32.5, 1.8, -11.5],
    badgeColor: '#0891B2',
    icon: 'office',
    showFloatingLabel: true,
  },
  {
    id: 'boxing-gym',
    name: 'โรงมวย (เก่า)',
    shortName: 'โรงมวย (เก่า)',
    zone: 'back',
    zoneLabel: 'โซนด้านหลัง (ทิศเหนือ)',
    description:
      'อาคารโรงมวยเก่าหลังคาเมทัลชีทสีเงิน ด้านหลังอาคารสำนักงาน พร้อมเวทีมวยจำลองอยู่ภายใน',
    highlights: ['หลังคาโครงเหล็กสีเทาเงิน', 'เวทีมวย 4 มุมพร้อมเชือกกั้นภายใน', 'ตั้งอยู่โซนด้านหลังอาคารสำนักงาน'],
    labelPos: [3, 8.2, -33],
    cameraPos: [15, 16, -15],
    cameraTarget: [3, 2.2, -33],
    badgeColor: '#7C3AED',
    icon: 'boxing',
    showFloatingLabel: true,
  },
  {
    id: 'volleyball',
    name: 'สนามวอลเลย์บอล',
    shortName: 'สนามวอลเลย์บอล',
    zone: 'back',
    zoneLabel: 'ระหว่างโรงมวยเก่าและ ป.ต้น',
    description:
      'สนามวอลเลย์บอลกลางแจ้งแนวทิศเหนือ-ใต้ สีฟ้า-ส้มสดใส ตั้งอยู่ระหว่างโรงมวยเก่าและอาคารเรียน ป.ต้น พร้อมตาข่ายและเสาไฟส่องสว่าง',
    highlights: ['วางแนวตั้งทิศเหนือ-ใต้ชัดเจน', 'พื้นสนามสีฟ้า-ส้ม ตาข่าย และเก้าอี้กรรมการ', 'เปิดไฟส่องสว่างสนามในตอนกลางคืน'],
    labelPos: [18.2, 5.8, -33.5],
    cameraPos: [9, 13, -17],
    cameraTarget: [18.2, 1.2, -33.5],
    badgeColor: '#EA580C',
    icon: 'lawn',
    showFloatingLabel: true,
  },
  {
    id: 'temple',
    name: 'วัดห้วยคู',
    shortName: 'วัดห้วยคู',
    zone: 'right',
    zoneLabel: 'โซนขวา (ทิศตะวันออก)',
    description:
      'วัดห้วยคู ตั้งอยู่ฝั่งขวาของโรงเรียน โดดเด่นด้วยอุโบสถหลังคาซ้อนชั้นสีส้มทองและช่อฟ้าวิจิตร',
    highlights: ['อุโบสถทรงไทยหลังคาซ้อนชั้นสีส้ม-ทอง', 'กำแพงแก้วล้อมลานวัด', 'โคมไฟและหน้าต่างวัดสว่างงดงามยามค่ำ'],
    labelPos: [32, 10.6, 14],
    cameraPos: [13, 18, 34],
    cameraTarget: [32, 3.2, 14],
    badgeColor: '#EA580C',
    icon: 'temple',
    showFloatingLabel: true,
  },
];

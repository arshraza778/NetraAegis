/**
 * ============================================================================
 *  SIMULATED DEMO DATA
 * ============================================================================
 *  Everything in this file is fictional and exists only to demonstrate the
 *  Overview dashboard UI. There is no CCTV integration, backend or AI model
 *  behind any of these values. Replace with real services in a later step.
 * ============================================================================
 */
import {
  Building2,
  Car,
  DoorClosed,
  DoorOpen,
  Dumbbell,
  Fence,
  LogOut,
  SquareParking,
  Trees,
  Waves,
} from 'lucide-react'

import type {
  ActivityEvent,
  Anomaly,
  Camera,
  DetectionCategory,
  EventType,
  Severity,
} from '../types'

export const DEMO_SOCIETY = {
  name: 'Green Valley Residency',
  note: 'Simulated demo society',
} as const

const minutesAgo = (minutes: number) => Date.now() - minutes * 60_000

export const DEMO_CAMERAS: Camera[] = [
  {
    id: 'CAM-01',
    number: 1,
    name: 'Main Gate — Entry',
    location: 'Main gate, inbound lane',
    zone: 'entry',
    status: 'online',
    icon: DoorOpen,
    resolution: '4K',
    fps: 25,
    hue: 265,
    map: { x: 189, y: 242, heading: -90 },
    peopleInView: 2,
    vehiclesInView: 1,
    detections: [
      { id: 'd1', label: 'Vehicle', confidence: 0.97, box: [22, 42, 38, 36] },
      { id: 'd2', label: 'Person', confidence: 0.93, box: [70, 36, 11, 42] },
    ],
  },
  {
    id: 'CAM-02',
    number: 2,
    name: 'Main Gate — Exit',
    location: 'Main gate, outbound lane',
    zone: 'entry',
    status: 'online',
    icon: LogOut,
    resolution: '4K',
    fps: 25,
    hue: 250,
    map: { x: 211, y: 242, heading: -90 },
    peopleInView: 1,
    vehiclesInView: 0,
    detections: [{ id: 'd1', label: 'Person', confidence: 0.9, box: [44, 36, 12, 44] }],
  },
  {
    id: 'CAM-03',
    number: 3,
    name: 'Tower A Lobby',
    location: 'Tower A, ground floor',
    zone: 'lobby',
    status: 'online',
    icon: Building2,
    resolution: '1080p',
    fps: 20,
    hue: 220,
    map: { x: 121, y: 77, heading: 180 },
    peopleInView: 1,
    vehiclesInView: 0,
    detections: [{ id: 'd1', label: 'Resident', confidence: 0.88, box: [56, 36, 13, 46] }],
  },
  {
    id: 'CAM-04',
    number: 4,
    name: 'Tower B Lobby',
    location: 'Tower B, ground floor',
    zone: 'lobby',
    status: 'online',
    icon: Building2,
    resolution: '1080p',
    fps: 20,
    hue: 210,
    map: { x: 121, y: 142, heading: 180 },
    peopleInView: 0,
    vehiclesInView: 0,
    detections: [],
  },
  {
    id: 'CAM-05',
    number: 5,
    name: 'Basement Parking P1',
    location: 'Basement level 1, ramp',
    zone: 'parking',
    status: 'online',
    icon: SquareParking,
    resolution: '1080p',
    fps: 15,
    hue: 195,
    map: { x: 200, y: 186, heading: 90 },
    peopleInView: 0,
    vehiclesInView: 2,
    detections: [
      { id: 'd1', label: 'Vehicle', confidence: 0.95, box: [10, 48, 30, 30] },
      { id: 'd2', label: 'Vehicle', confidence: 0.91, box: [58, 44, 32, 34] },
    ],
  },
  {
    id: 'CAM-06',
    number: 6,
    name: 'Visitor Parking',
    location: 'Visitor parking, east',
    zone: 'parking',
    status: 'alert',
    icon: Car,
    resolution: '4K',
    fps: 25,
    hue: 15,
    map: { x: 306, y: 196, heading: -90 },
    peopleInView: 1,
    vehiclesInView: 3,
    detections: [
      { id: 'd1', label: 'Loitering', confidence: 0.91, box: [62, 36, 12, 44], tone: 'alert' },
      { id: 'd2', label: 'Vehicle', confidence: 0.96, box: [8, 46, 30, 32] },
    ],
  },
  {
    id: 'CAM-07',
    number: 7,
    name: 'Clubhouse',
    location: 'Clubhouse entrance',
    zone: 'amenity',
    status: 'online',
    icon: Dumbbell,
    resolution: '1080p',
    fps: 20,
    hue: 290,
    map: { x: 200, y: 56, heading: 90 },
    peopleInView: 6,
    vehiclesInView: 0,
    detections: [
      { id: 'd1', label: 'Group (6)', confidence: 0.86, box: [24, 36, 46, 44] },
    ],
  },
  {
    id: 'CAM-08',
    number: 8,
    name: 'Swimming Pool',
    location: 'Pool deck, north side',
    zone: 'amenity',
    status: 'online',
    icon: Waves,
    resolution: '1080p',
    fps: 20,
    hue: 185,
    map: { x: 244, y: 125, heading: 180 },
    peopleInView: 4,
    vehiclesInView: 0,
    detections: [
      { id: 'd1', label: 'Person', confidence: 0.89, box: [18, 34, 11, 40] },
      { id: 'd2', label: 'Person', confidence: 0.84, box: [62, 38, 10, 36] },
    ],
  },
  {
    id: 'CAM-09',
    number: 9,
    name: "Children's Park",
    location: 'Play area, south-west',
    zone: 'amenity',
    status: 'online',
    icon: Trees,
    resolution: '1080p',
    fps: 15,
    hue: 140,
    map: { x: 95, y: 196, heading: -90 },
    peopleInView: 3,
    vehiclesInView: 0,
    detections: [{ id: 'd1', label: 'Person', confidence: 0.87, box: [36, 36, 10, 40] }],
  },
  {
    id: 'CAM-10',
    number: 10,
    name: 'Tower C Lobby',
    location: 'Tower C, ground floor',
    zone: 'lobby',
    status: 'online',
    icon: Building2,
    resolution: '1080p',
    fps: 20,
    hue: 230,
    map: { x: 279, y: 77, heading: 0 },
    peopleInView: 0,
    vehiclesInView: 0,
    detections: [],
  },
  {
    id: 'CAM-11',
    number: 11,
    name: 'Rear Gate',
    location: 'Service gate, north-east',
    zone: 'entry',
    status: 'offline',
    icon: DoorClosed,
    resolution: '1080p',
    fps: 0,
    hue: 0,
    map: { x: 330, y: 24, heading: 90 },
    peopleInView: 0,
    vehiclesInView: 0,
    detections: [],
    lastSeen: minutesAgo(23),
  },
  {
    id: 'CAM-12',
    number: 12,
    name: 'Perimeter — North Wall',
    location: 'Boundary wall, north',
    zone: 'perimeter',
    status: 'alert',
    icon: Fence,
    resolution: '4K',
    fps: 25,
    hue: 30,
    map: { x: 118, y: 22, heading: 0 },
    peopleInView: 1,
    vehiclesInView: 0,
    detections: [
      { id: 'd1', label: 'Motion', confidence: 0.78, box: [64, 36, 14, 42], tone: 'alert' },
    ],
  },
]

export const getCamera = (id: string | null | undefined) =>
  DEMO_CAMERAS.find((camera) => camera.id === id)

export const DEMO_EVENTS: ActivityEvent[] = [
  {
    id: 'evt-001',
    type: 'detection',
    severity: 'low',
    title: 'Delivery agent identified',
    description: 'Parcel delivery, routed to Tower B',
    cameraId: 'CAM-01',
    timestamp: minutesAgo(2),
    category: 'deliveries',
  },
  {
    id: 'evt-002',
    type: 'alert',
    severity: 'high',
    title: 'Loitering detected',
    description: 'Person stationary near parked vehicles for 6 min',
    cameraId: 'CAM-06',
    timestamp: minutesAgo(4),
    acknowledged: false,
  },
  {
    id: 'evt-003',
    type: 'access',
    severity: 'info',
    title: 'Resident vehicle exited',
    description: 'Plate DEMO-1187 · registered to Tower A',
    cameraId: 'CAM-02',
    timestamp: minutesAgo(6),
  },
  {
    id: 'evt-004',
    type: 'alert',
    severity: 'medium',
    title: 'Motion along perimeter wall',
    description: 'Movement outside the scheduled patrol window',
    cameraId: 'CAM-12',
    timestamp: minutesAgo(11),
    acknowledged: false,
  },
  {
    id: 'evt-005',
    type: 'access',
    severity: 'info',
    title: 'Visitor pass validated',
    description: 'Pre-approved guest for Tower A',
    cameraId: 'CAM-03',
    timestamp: minutesAgo(15),
  },
  {
    id: 'evt-006',
    type: 'detection',
    severity: 'low',
    title: 'Group gathering',
    description: '6 people at the clubhouse entrance',
    cameraId: 'CAM-07',
    timestamp: minutesAgo(18),
    category: 'people',
  },
  {
    id: 'evt-007',
    type: 'system',
    severity: 'medium',
    title: 'Camera offline',
    description: 'No video signal from the rear gate camera',
    cameraId: 'CAM-11',
    timestamp: minutesAgo(23),
  },
  {
    id: 'evt-008',
    type: 'alert',
    severity: 'medium',
    title: 'Tailgating at entry',
    description: 'Two vehicles passed on one gate opening',
    cameraId: 'CAM-01',
    timestamp: minutesAgo(32),
    acknowledged: true,
  },
  {
    id: 'evt-009',
    type: 'detection',
    severity: 'low',
    title: 'Unattended object cleared',
    description: 'Bag near the lift was collected by its owner',
    cameraId: 'CAM-04',
    timestamp: minutesAgo(41),
    category: 'people',
  },
  {
    id: 'evt-010',
    type: 'system',
    severity: 'info',
    title: 'Nightly backup completed',
    description: 'NVR footage archived (demo)',
    timestamp: minutesAgo(58),
  },
]

/** Detection counters since midnight — simulated. */
export const DEMO_DETECTION_COUNTS: Record<DetectionCategory, number> = {
  people: 842,
  vehicles: 316,
  deliveries: 74,
  animals: 23,
  faces: 9,
}

export const DETECTION_LABELS: Record<DetectionCategory, string> = {
  people: 'People',
  vehicles: 'Vehicles',
  deliveries: 'Deliveries',
  animals: 'Animals',
  faces: 'Unrecognised faces',
}

export const DEMO_SYSTEM = {
  uptimePercent: 99.2,
  storageUsedPercent: 62,
  retentionDays: 21,
  nvrName: 'NVR-01 (demo)',
} as const

export const DEMO_ANOMALIES: Anomaly[] = [
  {
    id: 'anm-1',
    title: 'Loitering pattern',
    detail: 'Same individual re-entered visitor parking 3× in 20 minutes.',
    cameraId: 'CAM-06',
    confidence: 0.91,
    severity: 'high',
  },
  {
    id: 'anm-2',
    title: 'After-hours perimeter activity',
    detail: 'Movement along the north wall outside the patrol schedule.',
    cameraId: 'CAM-12',
    confidence: 0.78,
    severity: 'medium',
  },
  {
    id: 'anm-3',
    title: 'Tailgating risk',
    detail: 'Two entries on a single gate opening in the last hour.',
    cameraId: 'CAM-01',
    confidence: 0.84,
    severity: 'medium',
  },
]

export const DEMO_SHIFT_SUMMARY =
  'Activity is normal for a weekday afternoon. Gate traffic is steady, amenity areas are moderately busy, and two alerts are awaiting review. The rear gate camera has been offline for over 20 minutes.'

/* -------------------------------------------------------------------------- */
/*  Simulated live activity                                                    */
/* -------------------------------------------------------------------------- */

interface EventTemplate {
  type: EventType
  severity: Severity
  title: string
  description: string
  cameraIds: string[]
  category?: DetectionCategory
}

const EVENT_TEMPLATES: EventTemplate[] = [
  {
    type: 'detection',
    severity: 'low',
    title: 'Person detected',
    description: 'Resident walking towards the lobby',
    cameraIds: ['CAM-03', 'CAM-04', 'CAM-10'],
    category: 'people',
  },
  {
    type: 'detection',
    severity: 'low',
    title: 'Vehicle detected',
    description: 'Car moving through the parking lane',
    cameraIds: ['CAM-05', 'CAM-06'],
    category: 'vehicles',
  },
  {
    type: 'detection',
    severity: 'low',
    title: 'Delivery agent identified',
    description: 'Courier waiting at the security desk',
    cameraIds: ['CAM-01'],
    category: 'deliveries',
  },
  {
    type: 'detection',
    severity: 'info',
    title: 'Stray animal spotted',
    description: 'Dog near the play area',
    cameraIds: ['CAM-09'],
    category: 'animals',
  },
  {
    type: 'access',
    severity: 'info',
    title: 'Resident vehicle entered',
    description: 'Registered plate matched (demo)',
    cameraIds: ['CAM-01'],
  },
  {
    type: 'access',
    severity: 'info',
    title: 'Visitor checked out',
    description: 'Guest exited via the main gate',
    cameraIds: ['CAM-02'],
  },
  {
    type: 'detection',
    severity: 'low',
    title: 'Pool occupancy changed',
    description: 'Swimmers in the pool area updated',
    cameraIds: ['CAM-08'],
    category: 'people',
  },
  {
    type: 'alert',
    severity: 'medium',
    title: 'Unrecognised face at entry',
    description: 'Face did not match the resident or visitor list',
    cameraIds: ['CAM-01', 'CAM-03'],
    category: 'faces',
  },
]

let simulatedCounter = 0

/** Builds one random, clearly fictional event for the live feed simulation. */
export function createSimulatedEvent(): ActivityEvent {
  const template = EVENT_TEMPLATES[Math.floor(Math.random() * EVENT_TEMPLATES.length)]
  const cameraId = template.cameraIds[Math.floor(Math.random() * template.cameraIds.length)]
  simulatedCounter += 1

  return {
    id: `sim-${Date.now()}-${simulatedCounter}`,
    type: template.type,
    severity: template.severity,
    title: template.title,
    description: template.description,
    cameraId,
    timestamp: Date.now(),
    category: template.category,
    acknowledged: template.type === 'alert' ? false : undefined,
  }
}

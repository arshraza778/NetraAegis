/**
 * ============================================================================
 *  SIMULATED DEMO DATA: investigation cases for the Investigations workspace.
 *  Nothing here comes from real CCTV analysis or a real AI model. Cases are
 *  layered on the platform's EXISTING records: each one points at an alert /
 *  incident event (features/dashboard/data/demo-data.ts), cameras by ID, and,
 *  where relevant, an anonymous appearance track from Person Search. No
 *  camera, alert or person record is redefined here. Wording describes what
 *  the system recorded and never concludes a crime or an identity.
 * ============================================================================
 */
import type { InvestigationSeed } from '../types'

export const SIMULATED_INVESTIGATIONS: InvestigationSeed[] = [
  {
    id: 'INV-2041',
    title: 'Extended dwell near parked vehicles, Visitor Parking',
    severity: 'high',
    summary:
      'The system flagged a person remaining stationary near parked vehicles on Visitor Parking for about six minutes. An anonymous appearance track with similar clothing was seen earlier on five cameras. Whether the two are the same person is not established.',
    primaryEventId: 'evt-002',
    related: [{ eventId: 'evt-003', relation: 'Exit activity in the same time window (context only)' }],
    track: { subjectId: 'trk-0142', lastSightingAt: -14 },
    anomalyId: 'anm-1',
    observations: [
      { id: 'o1', cameraId: 'CAM-06', at: -6, observation: 'A person becomes stationary beside parked vehicles; dwell timer starts.', evidence: 'Placeholder frame: one figure standing between two parked vehicles.', subject: 'person', confidence: 0.82, x: 0.66 },
      { id: 'o2', cameraId: 'CAM-06', at: 0, observation: 'Loitering alert raised after the dwell threshold was exceeded.', evidence: 'Placeholder frame: alert overlay on the stationary figure.', subject: 'person', confidence: 0.91, x: 0.66, eventId: 'evt-002' },
    ],
    ai: {
      headline: 'Dwell above threshold on Visitor Parking; link to earlier appearances is unconfirmed.',
      paragraphs: [
        'CAM-06 recorded a person standing still near parked vehicles for roughly six minutes, which exceeds the configured dwell threshold. This is why the alert was raised.',
        'An appearance track (trk-0142) with similar clothing was seen entering and moving through the site before the alert. The track is built from clothing similarity only. It does not show who the person is or what their intent was.',
      ],
      confidence: 0.74,
      confidenceNote: 'High for the dwell itself (direct detection). Lower for the link between the earlier track and the person at CAM-06.',
      uncertainties: [
        'The last track sighting (CAM-02, exit) is 14 minutes before the alert, so the person at CAM-06 may be someone else or may have re-entered.',
        'Clothing similarity is weak evidence: several people can dress alike.',
        'Dwell is common for innocent reasons such as waiting for a lift or a phone call.',
      ],
      nextSteps: ['Review CAM-06 footage from the start of the dwell.', 'Check the visitor log for expected guests at this time.', 'Decide whether on-site staff should check the area.'],
    },
    initial: {
      status: 'open',
      review: 'pending',
      reviewReason: 'Track link to earlier appearances is low-to-moderate confidence.',
    },
  },
  {
    id: 'INV-2042',
    title: 'Perimeter motion outside patrol window, North Wall',
    severity: 'critical',
    summary:
      'Motion was detected along the north boundary wall outside the scheduled patrol window while the Rear Gate camera was already offline, leaving part of the boundary with reduced coverage. No intrusion has been confirmed.',
    primaryEventId: 'evt-004',
    related: [{ eventId: 'evt-007', relation: 'Rear Gate camera offline in the same period (coverage gap)' }],
    track: { subjectId: 'trk-0203', lastSightingAt: 5 },
    anomalyId: 'anm-2',
    observations: [
      { id: 'o1', cameraId: 'CAM-12', at: 0, observation: 'Movement along the wall outside the patrol schedule.', evidence: 'Placeholder frame: motion box near the boundary wall.', subject: 'motion', confidence: 0.78, x: 0.7, eventId: 'evt-004' },
      { id: 'o2', cameraId: 'CAM-11', at: -2, observation: 'Rear Gate camera still offline; no footage available for the north-east boundary.', evidence: 'Placeholder: signal-lost state, no frame available.', subject: 'offline', confidence: 0.95, eventId: 'evt-007' },
    ],
    ai: {
      headline: 'Unscheduled motion on the north wall with a nearby camera outage; cause unknown.',
      paragraphs: [
        'CAM-12 detected movement near the north wall at a time with no patrol scheduled. The detector confidence is moderate because the subject is small and far from the lens.',
        'The Rear Gate camera has been offline for over 20 minutes, so activity near that corner cannot be checked. The outage and the motion may be unrelated.',
      ],
      confidence: 0.62,
      confidenceNote: 'Moderate. Motion is detected directly but the subject is distant, and coverage elsewhere on the boundary is reduced.',
      uncertainties: [
        'The moving object could be staff, an animal or wind-blown debris; the detector cannot tell.',
        'A clothing-based track (trk-0203) appears on CAM-12 at low visibility and may not be this subject.',
        'The camera outage may be a technical fault unrelated to the motion.',
      ],
      nextSteps: ['Ask the patrol team to check the north wall.', 'Restore or replace the Rear Gate camera feed.', 'Review CAM-12 footage manually.'],
    },
    initial: { status: 'open', review: 'not-requested' },
  },
  {
    id: 'INV-2043',
    title: 'Possible tailgating at main gate entry',
    severity: 'medium',
    summary: 'Two vehicles were recorded passing through the main gate on one barrier opening. The alert has been acknowledged and is being checked against gate logs.',
    primaryEventId: 'evt-008',
    related: [],
    anomalyId: 'anm-3',
    observations: [
      { id: 'o1', cameraId: 'CAM-01', at: -1, observation: 'First vehicle approaches the barrier and it opens.', evidence: 'Placeholder frame: vehicle at the barrier.', subject: 'vehicle', confidence: 0.96, x: 0.35 },
      { id: 'o2', cameraId: 'CAM-01', at: 0, observation: 'A second vehicle follows before the barrier closes.', evidence: 'Placeholder frame: two vehicles in the gate lane.', subject: 'vehicle', confidence: 0.84, x: 0.55, eventId: 'evt-008' },
      { id: 'o3', cameraId: 'CAM-05', at: 3, observation: 'Two vehicles enter Basement Parking P1 within a minute of each other.', evidence: 'Placeholder frame: vehicles on the parking ramp.', subject: 'vehicle', confidence: 0.7, x: 0.45 },
    ],
    ai: {
      headline: 'Two vehicles on one gate opening; the second may be an authorised vehicle.',
      paragraphs: [
        'CAM-01 shows a second vehicle passing through before the barrier closed. This pattern is typical of tailgating but also of two residents arriving together.',
        'Both vehicles later appear on the basement ramp. Gate logs would show whether the second vehicle was registered.',
      ],
      confidence: 0.84,
      confidenceNote: 'High that two vehicles used one opening. Whether access was authorised cannot be determined from video.',
      uncertainties: ['Registration status of the second vehicle is unknown in this demo.', 'The barrier may have been held open by security staff.'],
      nextSteps: ['Compare against the gate access log.', 'Remind security staff about single-vehicle entry.'],
    },
    initial: {
      status: 'under-review',
      review: 'not-requested',
      notes: [{ text: 'Gate log requested from the security desk.', author: 'Shift supervisor (demo)', afterPrimary: 6 }],
    },
  },
  {
    id: 'INV-2044',
    title: 'Rear Gate camera signal loss',
    severity: 'medium',
    summary: 'The Rear Gate camera stopped sending video and has been offline for more than 20 minutes. No recording exists for this period.',
    primaryEventId: 'evt-007',
    related: [{ eventId: 'evt-004', relation: 'Perimeter motion detected during the outage window' }],
    observations: [
      { id: 'o1', cameraId: 'CAM-11', at: -1, observation: 'Last video frame received from the camera.', evidence: 'Placeholder: final frame before signal loss.', subject: 'none', confidence: 0.99 },
      { id: 'o2', cameraId: 'CAM-11', at: 0, observation: 'Camera marked offline; no video signal.', evidence: 'Placeholder: signal-lost state.', subject: 'offline', confidence: 0.99, eventId: 'evt-007' },
    ],
    ai: {
      headline: 'Camera outage with an unknown cause.',
      paragraphs: ['The camera lost its video signal. Power, network and device faults all look the same from here, so the cause needs an on-site or network check.'],
      confidence: 0.95,
      confidenceNote: 'High that the camera is offline. The cause is not known.',
      uncertainties: ['Cause (power, network, hardware or tampering) is unknown.'],
      nextSteps: ['Check network and power at the Rear Gate.', 'Dispatch a technician if it does not recover.'],
    },
    initial: { status: 'open', review: 'not-requested' },
  },
  {
    id: 'INV-2045',
    title: 'Unattended bag near Tower B lift',
    severity: 'low',
    summary: 'A bag left near the Tower B lift was flagged as unattended and was collected by its owner a few minutes later. Closed with no action needed.',
    primaryEventId: 'evt-009',
    related: [],
    observations: [
      { id: 'o1', cameraId: 'CAM-04', at: -7, observation: 'A bag is left on the floor near the lift; no person in view.', evidence: 'Placeholder frame: object on the lobby floor.', subject: 'object', confidence: 0.77, x: 0.55 },
      { id: 'o2', cameraId: 'CAM-04', at: 0, observation: 'A person picks up the bag and leaves the frame.', evidence: 'Placeholder frame: figure collecting the object.', subject: 'person', confidence: 0.81, x: 0.55, eventId: 'evt-009' },
    ],
    ai: {
      headline: 'Bag unattended for about seven minutes, then collected.',
      paragraphs: ['The object was visible alone for several minutes and then taken by a person at the same spot. Nothing in the footage suggests a concern.'],
      confidence: 0.8,
      confidenceNote: 'High that the object was collected. Ownership is assumed from the person who collected it.',
      uncertainties: ['The system cannot confirm the person who collected the bag was its owner.'],
      nextSteps: ['No further action.'],
    },
    initial: {
      status: 'resolved',
      review: 'reviewed',
      reviewReason: 'Routine check of a low-severity alert.',
      reviewOutcome: 'supported',
      reviewComment: 'Footage checked; bag collected, no concern.',
      notes: [{ text: 'Checked the lobby on the next round. Nothing left behind.', author: 'Security officer (demo)', afterPrimary: 4 }],
    },
  },
  {
    id: 'INV-2046',
    title: 'Group gathering at Clubhouse entrance',
    severity: 'low',
    summary: 'Six people were detected together at the Clubhouse entrance. Gatherings are normal here; the case is open only to confirm it is a scheduled event.',
    primaryEventId: 'evt-006',
    related: [],
    observations: [
      { id: 'o1', cameraId: 'CAM-07', at: -4, observation: 'Several people begin gathering near the entrance.', evidence: 'Placeholder frame: small group at the door.', subject: 'group', confidence: 0.8, x: 0.45 },
      { id: 'o2', cameraId: 'CAM-07', at: 0, observation: 'Group of six detected together.', evidence: 'Placeholder frame: group detection box.', subject: 'group', confidence: 0.86, x: 0.45, eventId: 'evt-006' },
      { id: 'o3', cameraId: 'CAM-08', at: 6, observation: 'Occupancy at the pool deck rises by a few people.', evidence: 'Placeholder frame: people on the pool deck.', subject: 'person', confidence: 0.68, x: 0.3 },
    ],
    ai: {
      headline: 'Group of six at the Clubhouse; likely a social gathering.',
      paragraphs: ['The group count is consistent with a normal gathering. Nothing else unusual was detected on nearby cameras.'],
      confidence: 0.86,
      confidenceNote: 'High for the head count; the nature of the gathering is unknown.',
      uncertainties: ['Whether this is a booked event is not known to the system.'],
      nextSteps: ['Check the Clubhouse booking calendar.'],
    },
    initial: { status: 'open', review: 'not-requested' },
  },
]

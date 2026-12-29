import type { PreFlightIssue, PreFlightReport } from '../types';

export interface PreviewPageSection {
  zone: 'title' | 'subtitle' | 'body_1' | 'body_2' | 'equation' | 'footer';
  label?: string;
  text: string;
  kind: 'heading' | 'subtitle' | 'paragraph' | 'equation' | 'footer';
}

export interface PreviewPageData {
  pageNumber: number;
  headerLeft: string;
  headerRight: string;
  sections: PreviewPageSection[];
}

export interface MergeableOrderSummary {
  id: string;
  orderNumber: string;
  docName: string;
  shopName: string;
  pages: number;
  status: 'queued' | 'printing' | 'ready';
  deliveryFeeSaved: number;
}

export function getEnrichedIssuesForDocument(
  fileName: string,
  pageCount: number,
  simulateIssue?: string,
  baseIssues: PreFlightIssue[] = []
): PreFlightIssue[] {
  const lower = fileName.toLowerCase();
  const safeMaxPage = Math.max(1, pageCount || 1);

  if (lower.includes('machine_learning') || lower.includes('report') || simulateIssue === 'typo_warning') {
    const p2 = Math.min(2, safeMaxPage);
    const p3 = Math.min(3, safeMaxPage);
    return [
      {
        id: 'typo-cover-dept',
        type: 'typo',
        severity: 'warning',
        pageNumber: 1,
        title: 'Spelling Error on Cover Page',
        description: '"Deparment of Computor Science" has two typos in the department subtitle.',
        suggestedFix: 'Replace with "Department of Computer Science".',
        originalText: 'Deparment of Computor Science',
        replacementText: 'Department of Computer Science',
        highlightZone: 'subtitle',
      },
      {
        id: 'typo-p2-algo',
        type: 'typo',
        severity: 'warning',
        pageNumber: p2,
        title: 'Misspelled Technical Term',
        description: 'Found "algorithim" in the model overview paragraph on Page ' + p2 + '.',
        suggestedFix: 'Replace with "algorithm".',
        originalText: 'algorithim',
        replacementText: 'algorithm',
        highlightZone: 'body_1',
      },
      {
        id: 'typo-p3-eval',
        type: 'typo',
        severity: 'info',
        pageNumber: p3,
        title: 'Spelling Suggestion in Results',
        description: 'Found "recogntion" in the validation accuracy summary on Page ' + p3 + '.',
        suggestedFix: 'Replace with "recognition".',
        originalText: 'recogntion',
        replacementText: 'recognition',
        highlightZone: 'body_2',
      },
    ];
  }

  if (lower.includes('margin') || lower.includes('robotics') || simulateIssue === 'margin_error') {
    const p2 = Math.min(2, safeMaxPage);
    return [
      {
        id: 'margin-p2-eq',
        type: 'margin',
        severity: 'error',
        pageNumber: p2,
        title: 'Narrow Binding Margin on Page ' + p2,
        description: 'The inverse kinematics equation block extends into the 12mm spiral gutter and may clip when bound.',
        suggestedFix: 'Auto-fit margins to safe 12mm printable guides.',
        originalText: 'τ = Jᵀ(q) · F_ext + C(q, q̇)q̇ + g(q)',
        replacementText: 'τ = Jᵀ(q)·F_ext + C(q,q̇)q̇ + g(q) [Safe 12mm Fit]',
        highlightZone: 'equation',
      },
      {
        id: 'typo-p1-kinematics',
        type: 'typo',
        severity: 'warning',
        pageNumber: 1,
        title: 'Spelling Error in Lab Title',
        description: 'Found "Kinemetics" in the experiment overview subtitle.',
        suggestedFix: 'Replace with "Kinematics".',
        originalText: 'Kinemetics',
        replacementText: 'Kinematics',
        highlightZone: 'subtitle',
      },
    ];
  }

  if (baseIssues.length > 0) {
    return baseIssues.map((issue, idx) => ({
      ...issue,
      id: issue.id || `issue-${idx}`,
      highlightZone: issue.highlightZone || (issue.type === 'margin' ? 'equation' : 'subtitle'),
    }));
  }

  return [];
}

export function buildPreviewPage(
  fileName: string,
  pageNumber: number,
  totalPages: number,
  paperFormat: string
): PreviewPageData {
  const lower = fileName.toLowerCase();
  const cleanTitle = fileName.replace(/\.[^/.]+$/, '').replace(/_/g, ' ');

  if (lower.includes('machine_learning') || lower.includes('report')) {
    if (pageNumber === 1) {
      return {
        pageNumber,
        headerLeft: 'COVER · PROJECT REPORT',
        headerRight: paperFormat,
        sections: [
          {
            zone: 'title',
            kind: 'heading',
            text: 'Machine Learning Project Report',
          },
          {
            zone: 'subtitle',
            kind: 'subtitle',
            text: 'Deparment of Computor Science · Semester VI Submission',
          },
          {
            zone: 'body_1',
            kind: 'paragraph',
            label: 'Abstract',
            text: 'This report evaluates lightweight convolutional and transformer architectures deployed for real-time campus document classification and edge-device OCR inference.',
          },
          {
            zone: 'body_2',
            kind: 'paragraph',
            label: 'Prepared By',
            text: 'Alex Verma (2024CSB1042) · Supervised by Prof. R. Kulkarni · Campus AI Research Group.',
          },
          {
            zone: 'footer',
            kind: 'footer',
            text: `Academic Year 2026–27 · Page 1 of ${totalPages}`,
          },
        ],
      };
    }
    if (pageNumber === 2) {
      return {
        pageNumber,
        headerLeft: 'CHAPTER 1 · METHODOLOGY',
        headerRight: paperFormat,
        sections: [
          {
            zone: 'title',
            kind: 'heading',
            text: '1. Model Architecture & Training Pipeline',
          },
          {
            zone: 'subtitle',
            kind: 'subtitle',
            text: 'Quantized inference optimized for zero-latency student kiosks',
          },
          {
            zone: 'body_1',
            kind: 'paragraph',
            label: '1.1 Optimization Strategy',
            text: 'We fine-tuned a compact Vision-Language algorithim using mixed-precision FP16 gradients over 12,400 labeled campus print layouts, achieving strong convergence in 18 epochs.',
          },
          {
            zone: 'equation',
            kind: 'equation',
            text: 'L_total = α · L_CE(y, ŷ) + β · L_KL(P || Q) + λ ||W||₂²',
          },
          {
            zone: 'body_2',
            kind: 'paragraph',
            label: '1.2 Data Augmentation',
            text: 'Random perspective skew, mild toner grain, and 12mm binding shadow simulations ensure stable margin estimation across duplex laser scans.',
          },
          {
            zone: 'footer',
            kind: 'footer',
            text: `Machine Learning Project Report · Page ${pageNumber} of ${totalPages}`,
          },
        ],
      };
    }
    return {
      pageNumber,
      headerLeft: `CHAPTER ${Math.min(4, pageNumber - 1)} · RESULTS`,
      headerRight: paperFormat,
      sections: [
        {
          zone: 'title',
          kind: 'heading',
          text: `${pageNumber}. Experimental Validation & Benchmarks`,
        },
        {
          zone: 'subtitle',
          kind: 'subtitle',
          text: 'Cross-validation summary on 2,000 unseen PDF submissions',
        },
        {
          zone: 'body_1',
          kind: 'paragraph',
          label: 'Key Metric',
          text: 'Our pre-flight pipeline detects narrow gutter bleed within 140ms per sheet while preserving crisp vector typography at 300 DPI.',
        },
        {
          zone: 'body_2',
          kind: 'paragraph',
          label: 'Summary',
          text: 'Optical character recogntion accuracy reached 98.6% on printed lab manuals, reducing manual reprint waste by nearly 41% across peak exam week.',
        },
        {
          zone: 'footer',
          kind: 'footer',
          text: `Machine Learning Project Report · Page ${pageNumber} of ${totalPages}`,
        },
      ],
    };
  }

  if (lower.includes('margin') || lower.includes('robotics')) {
    if (pageNumber === 1) {
      return {
        pageNumber,
        headerLeft: 'LAB MANUAL · COVER',
        headerRight: paperFormat,
        sections: [
          {
            zone: 'title',
            kind: 'heading',
            text: 'Robotics Lab Manual & Control Systems',
          },
          {
            zone: 'subtitle',
            kind: 'subtitle',
            text: 'Inverse Kinemetics & Trajectory Planning · ME-304',
          },
          {
            zone: 'body_1',
            kind: 'paragraph',
            label: 'Lab Objectives',
            text: 'Students will derive Denavit-Hartenberg parameter tables, simulate 6-DOF manipulator torque curves, and print calibrated workspace plots.',
          },
          {
            zone: 'footer',
            kind: 'footer',
            text: `Department of Mechanical Engineering · Page 1 of ${totalPages}`,
          },
        ],
      };
    }
    return {
      pageNumber,
      headerLeft: `EXPERIMENT ${pageNumber - 1} · DYNAMICS`,
      headerRight: paperFormat,
      sections: [
        {
          zone: 'title',
          kind: 'heading',
          text: `Experiment ${pageNumber - 1}: Joint Torque Computation`,
        },
        {
          zone: 'subtitle',
          kind: 'subtitle',
          text: 'Lagrangian formulation with external end-effector load',
        },
        {
          zone: 'body_1',
          kind: 'paragraph',
          label: 'Procedure',
          text: 'Measure angular velocity sensors at 200Hz and record steady-state torque requirements under a 1.5 kg payload before spiral binding your lab sheet.',
        },
        {
          zone: 'equation',
          kind: 'equation',
          text: 'τ = Jᵀ(q) · F_ext + C(q, q̇)q̇ + g(q)',
        },
        {
          zone: 'body_2',
          kind: 'paragraph',
          label: 'Observation',
          text: 'Verify left gutter clearance of at least 12mm so punched spiral holes do not slice through the Jacobian transpose matrix.',
        },
        {
          zone: 'footer',
          kind: 'footer',
          text: `Robotics Lab Manual · Page ${pageNumber} of ${totalPages}`,
        },
      ],
    };
  }

  return {
    pageNumber,
    headerLeft: pageNumber === 1 ? 'DOCUMENT · COVER' : `PAGE ${pageNumber}`,
    headerRight: paperFormat,
    sections: [
      {
        zone: 'title',
        kind: 'heading',
        text: pageNumber === 1 ? cleanTitle : `${cleanTitle} — Section ${pageNumber}`,
      },
      {
        zone: 'subtitle',
        kind: 'subtitle',
        text: lower.includes('resume')
          ? 'Alex Verma · B.Tech Computer Science · Campus Placement Edition'
          : `Print-ready layout preview · ${paperFormat} 300 DPI`,
      },
      {
        zone: 'body_1',
        kind: 'paragraph',
        label: lower.includes('resume') ? 'Profile' : 'Overview',
        text: lower.includes('resume')
          ? 'Full-stack engineering student building low-latency campus logistics platforms, React/TypeScript interfaces, and automated print pre-flight tooling.'
          : 'All headings, paragraph blocks, and embedded vector margins are aligned cleanly inside the recommended safe printing area for crisp laser output.',
      },
      {
        zone: 'body_2',
        kind: 'paragraph',
        label: lower.includes('resume') ? 'Experience & Projects' : 'Print Check',
        text: lower.includes('resume')
          ? 'Led PaperPal campus print network serving 15+ local xerox hubs with zero-wait rack pickups, bulk xerox pricing, and tamper-evident privacy envelopes.'
          : 'No clipping, overflow, or font substitution warnings were detected on this page.',
      },
      {
        zone: 'footer',
        kind: 'footer',
        text: `${cleanTitle} · Page ${pageNumber} of ${totalPages}`,
      },
    ],
  };
}

export function applyReportEnrichment(
  report: PreFlightReport,
  fileName: string,
  pageCount: number,
  simulateIssue?: string
): PreFlightReport {
  const enriched = getEnrichedIssuesForDocument(fileName, pageCount, simulateIssue, report.issues);
  return {
    ...report,
    passed: enriched.length === 0,
    issues: enriched,
  };
}

export function computeMergedDeliverySummary(
  currentTotal: number,
  baseDeliveryFee: number,
  deliveryMethod: 'pickup' | 'quick_commerce',
  selectedMergeOrders: MergeableOrderSummary[]
): {
  deliveryFee: number;
  mergeFeeSaved: number;
  finalTotal: number;
  totalBundledDocs: number;
} {
  if (deliveryMethod === 'pickup') {
    return {
      deliveryFee: 0,
      mergeFeeSaved: 0,
      finalTotal: currentTotal,
      totalBundledDocs: 1,
    };
  }
  const mergeFeeSaved = selectedMergeOrders.reduce((acc, o) => acc + o.deliveryFeeSaved, 0);
  const deliveryFee = selectedMergeOrders.length > 0 ? Math.max(10, baseDeliveryFee - 5) : baseDeliveryFee;
  const finalTotal = Math.max(0, currentTotal - baseDeliveryFee + deliveryFee);
  return {
    deliveryFee,
    mergeFeeSaved: mergeFeeSaved + (selectedMergeOrders.length > 0 ? Math.max(0, baseDeliveryFee - deliveryFee) : 0),
    finalTotal,
    totalBundledDocs: 1 + selectedMergeOrders.length,
  };
}

export function parseWalkMinutes(walkTimeText: string): number {
  const match = walkTimeText.match(/(\d+(?:\.\d+)?)/);
  if (!match) return 3;
  const parsed = parseFloat(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 3;
}

export function formatSecondsCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins <= 0) return `${secs}s`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export function calculateLeaveTimeInfo(
  readyInSeconds: number,
  walkTimeText: string
): {
  walkMinutes: number;
  leaveInSeconds: number;
  statusLabel: string;
  detailLabel: string;
} {
  const walkMinutes = parseWalkMinutes(walkTimeText);
  const walkSeconds = Math.round(walkMinutes * 60);
  const leaveInSeconds = Math.max(0, Math.round(readyInSeconds - walkSeconds));
  const readyLabel = formatSecondsCountdown(readyInSeconds);

  if (leaveInSeconds <= 0) {
    return {
      walkMinutes,
      leaveInSeconds: 0,
      statusLabel: 'Leave now',
      detailLabel: `Walk takes ~${walkMinutes} min — your print will be ready when you arrive.`,
    };
  }

  return {
    walkMinutes,
    leaveInSeconds,
    statusLabel: `Leave in ${formatSecondsCountdown(leaveInSeconds)}`,
    detailLabel: `Print ready in ~${readyLabel} · ${walkMinutes} min walk to arrive right on time.`,
  };
}

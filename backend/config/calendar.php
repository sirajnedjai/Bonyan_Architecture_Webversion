<?php

return [
    // Manual scheduling classifications only. They do not synchronize with
    // milestones, tasks, quotations, or any other project-domain records.
    'types' => [
        'meeting' => 'Meeting',
        'milestone' => 'Milestone',
        'deadline' => 'Deadline',
        'inspection' => 'Inspection',
        'review' => 'Review',
        'proposal_deadline' => 'Proposal deadline',
    ],
];

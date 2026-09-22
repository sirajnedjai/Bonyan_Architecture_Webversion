<?php

return [
    'groups' => [
        [
            'group' => 'Projects',
            'permissions' => [
                ['key' => 'projects.progress', 'label' => 'Update project progress'],
            ],
        ],
        [
            'group' => 'Tasks',
            'permissions' => [
                ['key' => 'tasks.view_all', 'label' => 'View all office project tasks'],
            ],
        ],
        [
            'group' => 'Milestones',
            'permissions' => [
                ['key' => 'milestones.update', 'label' => 'Update project milestones'],
            ],
        ],
        [
            'group' => 'Documents',
            'permissions' => [
                ['key' => 'documents.upload', 'label' => 'Upload project documents'],
            ],
        ],
    ],

    // Existing role data used these names before the runtime checks were aligned.
    // Only aliases with equivalent behaviour are retained; all other unknown values
    // are ignored by the permission resolver.
    'legacy_aliases' => [
        'projects.edit' => 'projects.progress',
        'documents.create' => 'documents.upload',
    ],
];

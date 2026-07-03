<?php

namespace App\Enums;

enum QuestionType: string
{
    case SingleSelect = 'single_select';
    case MultiSelect = 'multi_select';
    case TrueFalse = 'true_false';
}

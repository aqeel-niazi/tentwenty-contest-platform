<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>{{ $subject ?? 'TenTwenty Contest Platform' }}</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.5; color: #111827;">
    <h2 style="margin-bottom: 0.5rem;">TenTwenty Contest Platform</h2>
    @if (!empty($contestName))
        <p style="color: #4b5563; margin-top: 0;"><strong>Contest:</strong> {{ $contestName }}</p>
    @endif
    <p>{!! nl2br(e($bodyText)) !!}</p>
</body>
</html>

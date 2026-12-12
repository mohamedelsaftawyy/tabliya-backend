// Avengers: Doomsday opens in Egypt on Wednesday 16 December 2026 at 12:00 AM Cairo time (UTC+2)
const RELEASE_DATE = new Date('2026-12-16T00:00:00+02:00');

// Work out the time left using the SERVER's clock, so the user's device time doesn't matter
const getCountdown = (req, res) => {
    const now = Date.now();
    let secondsLeft = Math.floor((RELEASE_DATE.getTime() - now) / 1000);

    if (secondsLeft < 0) {
        secondsLeft = 0;
    }

    const days = Math.floor(secondsLeft / 86400);
    const hours = Math.floor((secondsLeft % 86400) / 3600);
    const minutes = Math.floor((secondsLeft % 3600) / 60);
    const seconds = secondsLeft % 60;

    res.status(200).json({
        status: 'success',
        data: {
            movie: 'Avengers: Doomsday',
            releaseText: 'Wednesday 16 December 2026, 12:00 AM (Cairo time)',
            released: secondsLeft === 0,
            days,
            hours,
            minutes,
            seconds
        }
    });
};

module.exports = { getCountdown };
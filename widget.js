
// GitHub Contribution Heatmap — Lock Screen
// Scriptable

const GITHUB_USERNAME = args.widgetParameter || "<USERNAME>";
const GITHUB_TOKEN = Keychain.get("github_token");
const GITHUB_API_URL = "https://api.github.com/graphql";

// Original styling
const COLUMNS = 16;
const ROWS = 7;
const CELL_SIZE = 8;
const PADDING = 2;
const BORDER_RADIUS = 2;

// Fetch contribution data
async function getHeatmap() {
    const query = `
        query($username: String!) {
            user(login: $username) {
                contributionsCollection {
                    contributionCalendar {
                        weeks {
                            contributionDays {
                                contributionLevel
                                color
                            }
                        }
                    }
                }
            }
        }
    `;

    const request = new Request(GITHUB_API_URL);

    request.method = "POST";
    request.headers = {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + GITHUB_TOKEN
    };

    request.body = JSON.stringify({
        query: query,
        variables: {
            username: GITHUB_USERNAME
        }
    });

    const data = await request.loadJSON();

    if (request.response.statusCode !== 200) {
        throw new Error("GitHub API error");
    }

    if (data.errors || !data.data?.user) {
        throw new Error(
            data.errors?.[0]?.message || "User not found"
        );
    }

    return data.data.user.contributionsCollection
        .contributionCalendar;
}

// Original contribution opacity
function getLevel(level) {
    const levelMap = {
        NONE: 0,
        FIRST_QUARTILE: 1,
        SECOND_QUARTILE: 2,
        THIRD_QUARTILE: 3,
        FOURTH_QUARTILE: 4
    };

    return (levelMap[level] / 4) * 0.9 + 0.1;
}

// Create heatmap
async function createWidget() {
    const contributionsData = await getHeatmap();

    const widget = new ListWidget();

    widget.setPadding(0, 0, 0, 0);

    const weekOffset = contributionsData.weeks.length - COLUMNS;

    for (let row = 0; row < ROWS; row++) {
        const rowStack = widget.addStack();
        rowStack.spacing = PADDING;

        for (let col = 0; col < COLUMNS; col++) {
            const day = contributionsData.weeks[
                col + weekOffset
            ]?.contributionDays[row];

            if (!day) continue;

            const cell = rowStack.addStack();

            cell.backgroundColor = new Color(
                day.color,
                getLevel(day.contributionLevel)
            );

            cell.cornerRadius = BORDER_RADIUS;

            cell.size = new Size(
                CELL_SIZE,
                CELL_SIZE
            );
        }

        if (row < ROWS - 1) {
            widget.addSpacer(PADDING);
        }
    }

    return widget;
}

// Run
try {
    const widget = await createWidget();

    if (config.runsInWidget) {
        Script.setWidget(widget);
    } else {
        await widget.presentMedium();
    }

} catch (error) {
    const widget = new ListWidget();
    widget.addText("Error: " + error.message);

    if (config.runsInWidget) {
        Script.setWidget(widget);
    } else {
        await widget.presentMedium();
    }
}

Script.complete();

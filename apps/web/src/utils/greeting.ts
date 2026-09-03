export function getGreeting(name?: string | null) {
	const hour = new Date().getHours();
	let greeting = "Good morning";
	if (hour < 12) greeting = "Good morning";
	else if (hour < 18) greeting = "Good afternoon";
	else greeting = "Good evening";

	const firstName = name?.split(" ")[0] ?? "";
	return firstName ? `${greeting}, ${firstName}` : greeting;
}

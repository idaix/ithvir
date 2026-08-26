import { Link } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

type Params = {
	title: string | undefined;
	status: string | undefined;
};

const FormHeader = ({ title, status }: Params) => {
	return (
		<header className="static top-0 flex h-12 items-center justify-between rounded-b-lg border-b bg-card px-8">
			<div className="flex items-center gap-4">
				<Breadcrumb>
					<BreadcrumbList>
						<BreadcrumbItem>
							<BreadcrumbLink
								render={
									<Link to="/dashboard/trips" className="text-sm">
										Trips
									</Link>
								}
							/>
						</BreadcrumbItem>
						<BreadcrumbSeparator />
						<BreadcrumbItem>
							<BreadcrumbPage>{title}</BreadcrumbPage>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>
				{status && <Badge variant="secondary">{status}</Badge>}
			</div>
			{/* <div className="flex items-center gap-3">
        <Button variant="ghost">Save Draft</Button>
        <Button>Publish</Button>
      </div> */}
		</header>
	);
};

export default FormHeader;

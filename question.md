### Problem statement 
Reducing Urban Dust and Pollution Through Better Waste Recovery
Construction and demolition (C&D) waste, unmanaged debris, and poorly controlled material handling can contribute to urban dust, blocked public spaces, and avoidable pollution. At the same time, useful construction materials and electronic waste may be dumped, mixed, or sent through informal channels. Dust-control equipment, filtration systems, monitoring tools, and recovery facilities may exist but are not always coordinated or used where they are most needed.


### Things i want to build in particular 
RBAC ( for civilian and GHMC employee ) 
IMAGE detection, waste classification 
Interactive dumping map (a heatmap also for areas with more pollution/ dust / )
Material Recovery (filteration system)
Recycling (	Direct construction waste to suitable recycling and recovery centres.)
Dashboard ( Track pollution inspections, reported dust incidents and monitoring records. AQI Measurement) 
Connection to Dust control equipment ( 3d model virtual show)
Waste inspection reports 
Smart recovery facility allocation
As i dont have any IoT device to integrate i want to build a 3d visual for which based on pollution, air quality, it will start sprinklers or other devices 

### Other (  things can be optional , only choose important things )
1. Incident Intake

- Report debris or pollution with a photo, description, location, time and reporter
- Location is captured only after the user grants permission, or the user picks a point on the map
- Category suggestion when a report is submitted
- Before/after photo and field-note attachments
- Incident statuses: submitted → triaged → under_review → assigned → action_in_progress → resolved / rejected / duplicate / closed
- Every status change is logged with who made it, when, the old and new status, and a reason

2. AI Waste Classification

- Sorts images into 7 categories: concrete/rubble, brick/ceramic, metal, wood, plastic, mixed C&D debris, e-waste
- Each result includes the predicted class, a confidence score, the model version, an image reference and a timestamp
- Confirm / Change category / Unable to determine actions for the reviewer
- Low-confidence results go to manual review automatically
- An "unknown/other" option, so the model isn't forced to pick a category
- Model versions are tracked, and the evaluation reports precision, recall, F1 and a confusion matrix

3. Air-Quality Monitoring

- A registry of sensors and devices
- PM2.5 and PM10 readings stored as separate measurements
- Each reading has timestamps (observed_at and received_at), units, calibration metadata and quality flags
- Raw readings can't be changed; corrections are stored separately
- Stale or disconnected stations are visibly marked
- Labels for where data comes from: "simulated demo feed", "test sensor" or "live device feed"
- Thresholds are configurable and tied to a stated standard
- Charts showing the latest reading and recent trend

5. 3D Digital Twin

- A 3D view of a Hyderabad study area built with React Three Fiber, with buildings and roads
- Simple low-poly 3D markers for sites, sensors, debris, facilities and vehicles
- Every marker is linked to a real record in the backend
- Orbit, pan and zoom with camera limits; "fit to selected"; reset camera
- Click or tap to select; labels on hover and keyboard focus; selection halo
- Layer toggles: sites, debris, sensors, facilities, tasks, risk zones
- Filters: status, material category, time range, risk band
- A timeline or time filter
- Overlapping markers are grouped into clusters
- A legend that says whether data is measured, estimated or simulated
- A pollution overlay
- A 2D map/list fallback that gives the same access to records
- Separate screens for loading, empty data and WebGL not available

6. Geospatial

- Coordinates stored as WGS84 (EPSG:4326), converted to local scene coordinates for display
- PostGIS queries for nearby facilities, filtering within an area and ranking by distance
- Location accuracy is stored, and manually placed points are marked as such

7. Material Passport and Traceability

- Each material batch has a unique ID and a QR code that links to its record (no private data in the QR)
- The passport records source, category, quantity, condition, photos, owner, verification status, processor, transaction history and final outcome
- 13 lifecycle states, from draft through to closed, with rules for which moves are allowed
- Full audit trail; past states are never overwritten

8. Material Marketplace and Matching

- Suppliers list batches with category, quantity, pickup location, availability window and photos
- Recyclers publish the categories they accept, service area, capacity and batch size limits
- Rule-based matching: first filters by hard requirements, then ranks by distance, capacity, availability and verification
- An explanation of why each match was suggested
- E-waste is routed separately from C&D material
- A person has to confirm a match before it's accepted

9. Facility and Service-Provider Directory

- Facility types: C&D processor, metal recycler, wood recovery, e-waste, transporter, dust-control provider
- Each facility lists accepted materials, capacity, hours, verification status, data source and last_verified_at
- Admin workflow to verify, update or deactivate facilities

10. Dust Hotspot and Risk Intelligence

- A rule-based risk score or band, with an explanation of what drove it
- Inputs: PM readings, sensor freshness, debris volume, site activity, weather, repeat complaints
- Missing data returns "insufficient data" rather than being counted as zero
- Records the model version, time window and data sources used for each score

11. Prediction and Forecasting (later phase)

- Starts with a simple baseline (assume the next reading matches the last), with ML compared against it
- Splits data by time for training and testing
- For the MVP, a rule-based "risk outlook" instead

12. Dust-Control Resource Recommendation

- A catalogue of equipment: misting, wheel-wash, covered transport, containment, road cleaning, filtration
- Recommendations based on severity, distance, availability, capability and constraints
- Explains its reasoning and shows alternatives; a coordinator makes the final choice
- Intervention records: resource, operator, times, action, evidence, reviewer
- Before/after sensor comparison, with the time windows and other possible factors shown

13. Resource Allocation and Route Optimization

- Simple assignment by nearest available resource (greedy / shortest feasible distance)
- Route suggestions, with straight-line distance clearly labelled as not road distance
- Recommendations are kept separate from actual dispatch, and manual overrides are recorded

14. Incident and Task Management

- Incidents and tasks are separate entities that can be linked many-to-many
- Task statuses: proposed → approved → assigned → accepted → in_progress → blocked → completed → verified / cancelled
- A task counts as verified only after a reviewer checks it
- In-app notifications (email and SMS optional, with no private details in previews)

15. Analytics and Impact

- KPIs: reports, triage time, tasks, sensor uptime, quality flags, verified matches
- Material counted separately at each stage: listed, collected, received, processed, reused/recycled
- No unit mixing without a documented conversion
- Estimated environmental benefits show the factor used, its source and the uncertainty
- Filters by date, area, category and status
- Synthetic data is labelled in charts and exports

16. Administration and Security

- Role-based demo accounts for 7 roles: coordinator, site manager, contractor, recycler, field operator, analyst, resident
- Permissions are enforced on the backend
- User and role management, reference data, configuration
- Audit logs for sensitive changes
- Password hashing, rate limiting, upload checks (file size, type and signature), signed media URLs
- Data retention policies, and workflows for corrections and disputes

17. App Navigation

- Pages: Overview, 3D Twin, Incidents, Air Quality, Materials, Facilities, Operations, Analytics, Administration
- Every entity has a detail page with a stable URL
- Responsive layout, with a 2D drawer on mobile
- Dark operations-console theme, with color always paired with icons and text

18. Accessibility and Performance

- Full keyboard navigation, visible focus, screen-reader summaries for charts, reduced-motion support
- Repeated 3D objects drawn efficiently (instancing), level-of-detail, lazy loading, data loaded by visible area
- Status indicator showing whether external data sources are up

19. Developer and Delivery Features

- Docker Compose, database migrations, a repeatable seed dataset, a demo reset script
- Auto-generated API docs (OpenAPI), .env.example, a README, and a demo walkthrough for judges
- Unit, integration, frontend, 3D, model and end-to-end tests

Core end-to-end flow (MVP vertical slice): create incident → upload media → AI classify → human verify → show in 3D → create material batch → match facility → create task → record completion → update analytics.
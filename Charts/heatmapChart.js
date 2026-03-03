let hasAnimated = false;

function drawHeatmap(svgContainer, containerWidth, containerHeight, isActive = false) {
    // If this is not an active section and we haven't animated yet, just return
    if (!isActive && !hasAnimated) {
        return;
    }
    
    // Clear existing content
    svgContainer.selectAll("*").remove();

    // Set animation flag
    hasAnimated = true;

    // Setup dimensions with minimum sizes and adjusted margins
    const margin = {top: 50, right: 80, bottom: 200, left: 300};
    
    // Ensure minimum dimensions
    const minWidth = 600;
    const minHeight = 400;
    
    // Calculate actual dimensions, taking into account minimums
    const width = Math.max(minWidth, containerWidth) - margin.left - margin.right;
    const height = Math.max(minHeight, containerHeight) - margin.top - margin.bottom;

    // Set the SVG size
    svgContainer
        .attr("width", width + margin.left + margin.right)
        .attr("height", height + margin.top + margin.bottom);

    // Create chart group
    const svg = svgContainer
        .append("g")
        .attr("transform", `translate(${margin.left}, ${margin.top})`);

    // Industry names for X-axis
    const industries = [
        "Accommodation, food, and leisure", "Advanced manufacturing", "Agriculture, forestry, and fishing",
        "Automotive and aerospace", "Chemical and advanced materials", "Education and training",
        "Electronics", "Energy technology and utilities", "Financial services and capital markets",
        "Government and public sector", "Information and technology services", "Infrastructure",
        "Insurance and pensions management", "Medical and healthcare services", "Mining and metals",
        "Oil and gas", "Production of consumer goods", "Professional services",
        "Real estate", "Retail and wholesale of consumer goods", "Supply chain and transportation",
        "Telecommunications"
    ];

    // Load data
    d3.json("../data/d3_wef_skill_importance.json", function(error, rawData) {
            if (error) {
                console.error("Error loading data:", error);
                return;
            }
            // Get skills from first data entry
            const orderedSkills = Object.keys(rawData[0]);

            // Transform data to long format
            let longData = [];
            rawData.forEach((industryData, i) => {
                if (i < industries.length) {
                    const industryName = industries[i];
                    orderedSkills.forEach(skillName => {
                        if (industryData.hasOwnProperty(skillName)) {
                            const value = !isNaN(parseFloat(industryData[skillName])) ? +industryData[skillName] : 0;
                            longData.push({
                                industry: industryName,
                                skill: skillName,
                                value: value
                            });
                        }
                    });
                }
            });

            // Scales
            const x = d3.scaleBand()
                .range([0, width])
                .domain(industries)
                .padding(0.05);

            const y = d3.scaleBand()
                .range([height, 0])
                .domain(orderedSkills)
                .padding(0.05);

            // Create a linear scale for the colors
            const myColor = d3.scaleLinear()
                .domain([0, 100])
                .range(["#f7fbff", "#08519c"]);

            // Add axes with animation
            // X-axis
            const xAxis = svg.append("g")
                .attr("class", "x-axis axis")
                .attr("transform", `translate(0, ${height})`);
            
            xAxis.call(d3.axisBottom(x).tickSize(0))
                .call(g => g.select(".domain").remove())
                .selectAll("text")
                .style("text-anchor", "end")
                .attr("dx", "-.8em")
                .attr("dy", ".15em")
                .attr("transform", "rotate(-60)")
                .style("font-size", "11px")
                .style("opacity", 0) // Start invisible
                .transition()
                .duration(800)
                .delay((d, i) => i * 50) // Stagger text appearance
                .style("opacity", 1);

            // Y-axis with animation
            const yAxis = svg.append("g")
                .attr("class", "y-axis axis");
            
            yAxis.call(d3.axisLeft(y).tickSize(0))
                .call(g => g.select(".domain").remove())
                .selectAll("text")
                .style("font-size", "11px")
                .style("opacity", 0) // Start invisible
                .transition()
                .duration(800)
                .delay((d, i) => i * 50) // Stagger text appearance
                .style("opacity", 1);

            // Remove any existing tooltip
            d3.selectAll(".heatmap-tooltip").remove();
            
            // Tooltip setup
            const tooltip = d3.select("body").append("div")
                .attr("class", "heatmap-tooltip tooltip")
                .style("opacity", 0)
                .style("position", "fixed") // Use fixed instead of absolute
                .style("background-color", "white")
                .style("border", "solid")
                .style("border-width", "1px")
                .style("border-radius", "5px")
                .style("padding", "10px")
                .style("pointer-events", "none")
                .style("z-index", "1000"); // Ensure tooltip is above other elements

            // Mouse event handlers
            const mouseover = function(d) {
                tooltip.style("opacity", 0.9);
                d3.select(this)
                    .style("stroke", "black")
                    .style("stroke-width", "1px")
                    .style("opacity", 1);
            };

            const mousemove = function(d) {
                const event = d3.event;
                tooltip
                    .html(`<strong>${d.skill}</strong><br>` +
                          `<strong>${d.industry}</strong><br>` +
                          `Wichtigkeit: ${d.value}%`)
                    .style("left", (event.clientX + 15) + "px")
                    .style("top", (event.clientY - 28) + "px");
            };

            const mouseleave = function(d) {
                tooltip.style("opacity", 0);
                d3.select(this)
                    .style("stroke", "none")
                    .style("opacity", 0.9);
            };

            // Add heatmap cells with animation
            const tiles = svg.selectAll(".tile")
                .data(longData, d => `${d.industry}:${d.skill}`);
                
            // Exit selection
            tiles.exit().remove();
            
            // Enter selection
            const tilesEnter = tiles.enter()
                .append("rect")
                .attr("class", "tile")
                .attr("x", d => x(d.industry))
                .attr("y", d => y(d.skill))
                .attr("width", x.bandwidth())
                .attr("height", y.bandwidth())
                .style("fill", d => myColor(d.value))
                .style("stroke-width", 0)
                .style("opacity", 0) // Start invisible
                .on("mouseover", mouseover)
                .on("mousemove", mousemove)
                .on("mouseleave", mouseleave);

            // Merge selections
            const allTiles = tiles.merge(tilesEnter);

            // If this is an active scroll section, animate the tiles
            if (isActive) {
                allTiles
                    .style("opacity", 0) // Ensure all tiles start invisible
                    .transition()
                    .duration(1000)
                    .delay((d, i) => {
                        // Calculate row and column for cascade effect
                        const row = orderedSkills.indexOf(d.skill);
                        const col = industries.indexOf(d.industry);
                        return (row + col) * 20; // Cascade from top-left to bottom-right
                    })
                    .style("opacity", 0.9);
            } else {
                // If not active, show tiles immediately
                allTiles.style("opacity", 0.9);
            }

            // Add title and source with better positioning
            svg.append("text")
                .attr("x", width / 4)
                .attr("y", -margin.top/2)
                .attr("text-anchor", "middle")
                .style("font-size", "14px")
                .style("font-weight", "bold")
                .text("Zentrale Skills in den Augen der Arbeitgeber");

            svg.append("text")
                .attr("x", width)
                .attr("y", height + margin.bottom - 10)
                .attr("text-anchor", "end")
                .style("font-size", "12px")
                .style("fill", "grey")
                .text("Quelle: World Economic Forum, Future of Jobs Report 2025");
        });
}

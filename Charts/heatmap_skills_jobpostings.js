let jobPostingsHeatmapAnimated = false;

function drawJobPostingsHeatmap(svgContainer, containerWidth, containerHeight, isActive = false) {
    // If this is not an active section and we haven't animated yet, just return
    if (!isActive && !jobPostingsHeatmapAnimated) {
        return;
    }
    
    // Clear existing content
    svgContainer.selectAll("*").remove();

    // Set animation flag
    jobPostingsHeatmapAnimated = true;

    // Setup dimensions with minimum sizes and adjusted margins
    // Adjusted for flipped axes - need more space at bottom for skills labels
    const margin = {top: 50, right: 80, bottom: 180, left: 180};
    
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

    // Load data
    d3.json("../data/d3_industry_skill.json", function(error, rawData) {
            if (error) {
                console.error("Error loading data:", error);
                svg.append("text")
                    .text("Error loading data.")
                    .attr("x", width/2)
                    .attr("y", height/2)
                    .attr("text-anchor", "middle")
                    .attr("fill", "red");
                return;
            }
            
            // Extract industries from the data
            const industries = rawData.map(d => d.Industry);
            
            // Get skills (excluding the "Industry" property)
            const skills = Object.keys(rawData[0]).filter(key => key !== "Industry");

            // Transform data to long format
            let longData = [];
            rawData.forEach(industryData => {
                const industryName = industryData.Industry;
                skills.forEach(skillName => {
                    const value = !isNaN(parseFloat(industryData[skillName])) ? +industryData[skillName] : 0;
                    longData.push({
                        industry: industryName,
                        skill: skillName,
                        value: value
                    });
                });
            });

            // FLIPPED AXES: Skills on x-axis (bottom), Industries on y-axis (left)
            const x = d3.scaleBand()
                .range([0, width])
                .domain(skills)  // Now skills are on x-axis
                .padding(0.05);

            const y = d3.scaleBand()
                .range([0, height])
                .domain(industries) // Now industries are on y-axis
                .padding(0.05);

            // Create a color scale for the heatmap
            const myColor = d3.scaleLinear()
                .domain([0, d3.max(longData, d => d.value)])
                .range(["#f7fbff", "#08519c"]);

            // Add x-axis (skills) with animation
            const xAxis = svg.append("g")
                .attr("class", "x-axis axis")
                .attr("transform", `translate(0, ${height})`);
            
            xAxis.call(d3.axisBottom(x).tickSize(0))
                .call(g => g.select(".domain").remove())
                .selectAll("text")
                .style("text-anchor", "end")
                .attr("dx", "-.8em")
                .attr("dy", ".15em")
                .attr("transform", "rotate(-60)")  // Rotate skill labels for readability
                .style("font-size", "11px")
                .style("opacity", 0) // Start invisible
                .transition()
                .duration(800)
                .delay((d, i) => i * 50) // Stagger text appearance
                .style("opacity", 1);

            // Add y-axis (industries) with animation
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
            d3.selectAll(".jobpostings-heatmap-tooltip").remove();
            
            // Tooltip setup
            const tooltip = d3.select("body").append("div")
                .attr("class", "jobpostings-heatmap-tooltip tooltip")
                .style("opacity", 0)
                .style("position", "fixed")
                .style("background-color", "white")
                .style("border", "solid")
                .style("border-width", "1px")
                .style("border-radius", "5px")
                .style("padding", "10px")
                .style("pointer-events", "none")
                .style("z-index", "1000");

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
                          `Nennungsrate: ${d.value.toFixed(2)}%`)
                    .style("left", (event.clientX + 15) + "px")
                    .style("top", (event.clientY - 28) + "px");
            };

            const mouseleave = function(d) {
                tooltip.style("opacity", 0);
                d3.select(this)
                    .style("stroke", "none")
                    .style("opacity", 0.9);
            };

            // Add heatmap cells with animation - updated for flipped axes
            const tiles = svg.selectAll(".tile")
                .data(longData, d => `${d.industry}:${d.skill}`);
                
            // Exit selection
            tiles.exit().remove();
            
            // Enter selection - UPDATED: x now uses skill, y uses industry
            const tilesEnter = tiles.enter()
                .append("rect")
                .attr("class", "tile")
                .attr("x", d => x(d.skill))      // Changed: now skill is on x-axis
                .attr("y", d => y(d.industry))   // Changed: now industry is on y-axis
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
                        // Calculate row and column for cascade effect - Updated for flipped axes
                        const row = industries.indexOf(d.industry);
                        const col = skills.indexOf(d.skill);
                        return (row + col) * 20; // Cascade from top-left to bottom-right
                    })
                    .style("opacity", 0.9);
            } else {
                // If not active, show tiles immediately
                allTiles.style("opacity", 0.9);
            }

            // Add title and source
            svg.append("text")
                .attr("x", width / 2)
                .attr("y", -margin.top/2)
                .attr("text-anchor", "middle")
                .style("font-size", "14px")
                .style("font-weight", "bold")
                .text("Skills-Verteilung in Stellenanzeigen per Branche");

            // Add color legend
            const legendWidth = 250;
            const legendHeight = 25;
            const maxValue = d3.max(longData, d => d.value);
            
            // Create color scale gradient for legend
            const legendScale = d3.scaleLinear()
                .domain([0, maxValue])
                .range([0, legendWidth]);
                
            const legendAxis = d3.axisBottom(legendScale)
                .tickFormat(d => d.toFixed(1) + "%")
                .tickSize(6)
                .ticks(6);
            
            // Create a gradient for the legend
            const defs = svg.append("defs");
            const linearGradient = defs.append("linearGradient")
                .attr("id", "heatmap-color-gradient")
                .attr("x1", "0%")
                .attr("y1", "0%")
                .attr("x2", "100%")
                .attr("y2", "0%");
                
            // Add color stops to the gradient
            linearGradient.append("stop")
                .attr("offset", "0%")
                .attr("stop-color", myColor(0));
                
            linearGradient.append("stop")
                .attr("offset", "100%")
                .attr("stop-color", myColor(maxValue));
            
            // Position the legend
            const legendGroup = svg.append("g")
                .attr("class", "legend")
                .attr("transform", `translate(${width - legendWidth - 20}, ${-30})`);
            
            // Add the colored rectangle
            legendGroup.append("rect")
                .attr("width", legendWidth)
                .attr("height", legendHeight)
                .style("fill", "url(#heatmap-color-gradient)")
                .style("stroke", "#333")
                .style("stroke-width", "0.5px");
            
            // Add the axis to the legend
            legendGroup.append("g")
                .attr("transform", `translate(0, ${legendHeight})`)
                .call(legendAxis)
                .selectAll("text")
                .style("font-size", "10px")
                .style("font-weight", "400");
                
            // Add legend title
            legendGroup.append("text")
                .attr("x", 0)
                .attr("y", -8)
                .style("font-size", "11px")
                .style("font-weight", "500")
                .text("Nennungsrate (%)");
                
            // Add some padding between axis ticks and numbers
            legendGroup.selectAll(".tick text")
                .attr("dy", "1em");

        //     svg.append("text")
        //         .attr("x", width)
        //         .attr("y", height + margin.bottom - 10)
        //         .attr("text-anchor", "end")
        //         .style("font-size", "12px")
        //         .style("fill", "grey")
        //         .text("Source: Jobs.ch Job Postings Analysis");
 });
}
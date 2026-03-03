function drawBubbleChart(svgElement, containerWidth, containerHeight) {
    // Clear any existing content
    svgElement.selectAll("*").remove();

    // Add space on the right for the legend
    const margin = { top: 50, right: 220, bottom: 60, left: 100 };
    const width = containerWidth - margin.left - margin.right;
    const height = containerHeight - margin.top - margin.bottom;

    // Create chart group
    const chartGroup = svgElement.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);
        
    // Add a background rectangle for the chart area
    chartGroup.append("rect")
        .attr("width", width)
        .attr("height", height)
        .attr("fill", "#ffffff")
        .attr("stroke", "#e0e0e0")
        .attr("stroke-width", 1);

    // Create tooltip
    const tooltip = d3.select("body").append("div")
        .attr("class", "tooltip")
        .style("opacity", 0);

    // Load and process data
    d3.text("data/d3_kununu_Salaries_bubble_chart.json", function(error, text) {
        if (error) {
            console.error("Error loading data:", error);
            chartGroup.append("text").text("Error loading data.").attr("x", 10).attr("y", 20).attr("fill", "red");
            return;
        }
        
        // Parse the NDJSON format (one JSON object per line)
        const rawData = text.split('\n')
            .filter(line => line.trim() && !line.trim().startsWith('//')) // Remove empty lines and comment lines
            .map(line => {
                try {
                    return JSON.parse(line);
                } catch(e) {
                    console.error("Error parsing line:", line);
                    return null;
                }
            })
            .filter(d => d !== null); // Remove any failed parses
            
        // Ensure all numeric values are properly typed
        rawData.forEach(d => {
            d.frequency = +d.frequency;
            d.avg_salary = +d.avg_salary;
            d.avg_lower_salary = +d.avg_lower_salary;
            d.avg_upper_salary = +d.avg_upper_salary;
            d.salary_score = +d.salary_score;
            d.frequency_score = +d.frequency_score;
            d.future_score = +d.future_score;
        });

        // Create scales
        const xScale = d3.scaleLinear()
            .domain([0, d3.max(rawData, d => d.frequency) * 1.1]) // Add 10% padding
            .range([0, width]);

        const yScale = d3.scaleLinear()
            .domain([
                d3.min(rawData, d => d.avg_salary) * 0.9, // Add some padding at bottom
                d3.max(rawData, d => d.avg_salary) * 1.05  // Add some padding at top
            ])
            .range([height, 0]); // Reversed because SVG y-axis is top-down

        // Size scale for bubbles based on future_score
        const sizeScale = d3.scaleSqrt()
            .domain([0, d3.max(rawData, d => d.future_score)])
            .range([3, 25]); // Min/Max radius

        // Color scale based on salary_score - light to dark blue
        const colorScale = d3.scaleLinear()
            .domain([0, 1]) // salary_score is already normalized 0-1
            .range(["#e0f3f8", "#08519c"]); // Light blue to dark blue

        // Draw axes
        // X-axis
        const xAxis = d3.axisBottom(xScale)
            .ticks(6)
            .tickFormat(d => d);

        chartGroup.append("g")
            .attr("class", "x-axis")
            .attr("transform", `translate(0, ${height})`)
            .call(xAxis);

        // X-axis label
        chartGroup.append("text")
            .attr("class", "axis-label")
            .attr("x", width / 2)
            .attr("y", height + 40)
            .attr("text-anchor", "middle")
            .text("Häufigkeit (Anzahl Jobtitel)");

        // Y-axis with thousands separator for salary values
        const yAxis = d3.axisLeft(yScale)
            .ticks(8)
            .tickFormat(d => {
                // Format with thousands separator but more compact
                if (d >= 100000) {
                    return Math.round(d/1000) + "'" + "000 CHF";
                } else {
                    return d.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "'") + " CHF";
                }
            });

        chartGroup.append("g")
            .attr("class", "y-axis")
            .call(yAxis);

        // Y-axis label with more space
        chartGroup.append("text")
            .attr("class", "axis-label")
            .attr("transform", "rotate(-90)")
            .attr("x", -height / 2)
            .attr("y", -90) // Increase distance from axis
            .attr("text-anchor", "middle")
            .text("Durchschnittsgehalt (CHF)");

        // Draw grid lines
        // Horizontal grid lines
        chartGroup.append("g")
            .attr("class", "grid")
            .selectAll("line.horizontal")
            .data(yScale.ticks(8))
            .enter()
            .append("line")
            .attr("class", "horizontal")
            .attr("x1", 0)
            .attr("x2", width)
            .attr("y1", d => yScale(d))
            .attr("y2", d => yScale(d))
            .attr("stroke", "#e0e0e0")
            .attr("stroke-width", 0.5);

        // Vertical grid lines
        chartGroup.append("g")
            .attr("class", "grid")
            .selectAll("line.vertical")
            .data(xScale.ticks(6))
            .enter()
            .append("line")
            .attr("class", "vertical")
            .attr("x1", d => xScale(d))
            .attr("x2", d => xScale(d))
            .attr("y1", 0)
            .attr("y2", height)
            .attr("stroke", "#e0e0e0")
            .attr("stroke-width", 0.5);

        // Draw bubbles
        const bubbles = chartGroup.selectAll(".bubble")
            .data(rawData)
            .enter()
            .append("circle")
            .attr("class", "bubble")
            .attr("cx", d => xScale(d.frequency))
            .attr("cy", d => yScale(d.avg_salary))
            .attr("r", 0) // Start with radius 0 for animation
            .attr("fill", d => colorScale(d.salary_score))
            .attr("stroke", "#333")
            .attr("stroke-width", 0.5)
            .attr("opacity", 0.7)
            .on("mouseover", function(d) {
                // Enlarge bubble slightly on hover
                d3.select(this)
                    .transition()
                    .duration(150)
                    .attr("opacity", 0.9)
                    .attr("stroke-width", 1.5);
                
                // Show tooltip
                tooltip.transition()
                    .duration(200)
                    .style("opacity", 0.9);
                
                tooltip.html(`
                    <strong>${d.Industry}</strong><br/>
                    Gehalt: ${d.avg_salary.toLocaleString('de-CH')} CHF<br/>
                    Spanne: ${d.avg_lower_salary.toLocaleString('de-CH')} - ${d.avg_upper_salary.toLocaleString('de-CH')} CHF<br/>
                    Häufigkeit: ${d.frequency} Jobs<br/>
                    Zukunftsscore: ${(d.future_score * 100).toFixed(1)}%
                `)
                    .style("left", (d3.event.pageX + 10) + "px")
                    .style("top", (d3.event.pageY - 28) + "px");
            })
            .on("mouseout", function(d) {
                // Restore bubble size on mouseout
                d3.select(this)
                    .transition()
                    .duration(150)
                    .attr("opacity", 0.7)
                    .attr("stroke-width", 0.5);
                
                // Hide tooltip
                tooltip.transition()
                    .duration(500)
                    .style("opacity", 0);
            });

        // Animate bubbles growing
        bubbles.transition()
            .duration(800)
            .delay((d, i) => i * 20)
            .attr("r", d => sizeScale(d.future_score));

        // Add labels for industries (hidden by default, but keep the structure for potential future use)
        const labels = chartGroup.selectAll(".label")
            .data(rawData)
            .enter()
            .append("text")
            .attr("class", "label")
            .attr("x", d => xScale(d.frequency))
            .attr("y", d => yScale(d.avg_salary) - sizeScale(d.future_score) - 3)
            .attr("text-anchor", "middle")
            .attr("font-size", d => {
                // Scale font size based on future_score, but keep within reasonable limits
                const baseSize = 9;
                const scaleFactor = 0.5;
                return Math.max(7, Math.min(12, baseSize + d.future_score * scaleFactor * 10)) + "px";
            })
            .attr("opacity", 0) // Hide all labels
            .text(d => d.Industry);

        // Title
        chartGroup.append("text")
            .attr("class", "chart-title")
            .attr("x", width / 2)
            .attr("y", -20)
            .attr("text-anchor", "middle")
            .attr("font-size", "18px")
            .attr("font-weight", "bold")
            .text("Branchenübersicht: Gehalt vs. Häufigkeit");

        // Subtitle
        chartGroup.append("text")
            .attr("class", "chart-subtitle")
            .attr("x", width / 2)
            .attr("y", 0)
            .attr("text-anchor", "middle")
            .attr("font-size", "12px")
            .attr("fill", "#666")
            //.text("Bubble-Größe = Zukunftsrelevanz (basierend auf Gehalt und Häufigkeit)");

        // Add legend outside the chart area
        const legendX = width + 20; // Position legend to the right of the chart
        const legendY = 10;
        
        // Create a separate scale for the legend circles - smaller than the main visualization
        const legendSizeScale = d3.scaleSqrt()
            .domain([0, d3.max(rawData, d => d.future_score)])
            .range([3, 20]); // Smaller range for legend circles

        // Future score (bubble size) legend
        const legendSizes = [0.1, 0.25, 0.5];
        const legendLabels = ["Niedrig", "", "Hoch"];
        
        // Create a legend container group
        const legendContainer = chartGroup.append("g")
            .attr("class", "legend-container")
            .attr("transform", `translate(${legendX}, ${legendY})`);
            
        // Add background rectangle for legend
        legendContainer.append("rect")
            .attr("x", -10)
            .attr("y", -20)
            .attr("width", 150)
            .attr("height", 370)
            .attr("fill", "#f9f9f9")
            .attr("rx", 5)
            .attr("ry", 5)
            .attr("stroke", "#ddd")
            .attr("stroke-width", 1)
            .attr("opacity", 0.9);
            
        // Legend header
        legendContainer.append("text")
            .attr("class", "legend-header")
            .attr("x", 65)
            .attr("y", 0)
            .attr("font-size", "11px")
            .attr("font-weight", "bold")
            .attr("text-anchor", "middle")
            .text("Legende");
            
        // Legend title for size
        legendContainer.append("text")
            .attr("class", "legend-title")
            .attr("x", 0)
            .attr("y", 20)
            .attr("font-size", "10px")
            .attr("font-weight", "bold")
            .text("Zukunftsrelevanz:");

        // Size legend circles - use the new legendSizeScale instead of sizeScale
        legendContainer.append("g")
            .selectAll("circle")
            .data(legendSizes)
            .enter()
            .append("circle")
            .attr("cx", 25)
            .attr("cy", (d, i) => 40 + i * 20) // Increase spacing between circles
            .attr("r", d => legendSizeScale(d))
            .attr("fill", "none")
            .attr("stroke", "#333")
            .attr("stroke-width", 1);

        // Size legend labels - adjust y-position to match new spacing
        legendContainer.append("g")
            .selectAll("text")
            .data(legendLabels)
            .enter()
            .append("text")
            .attr("x", 55)
            .attr("y", (d, i) => 44 + i * 20)
            .attr("font-size", "9px")
            .text(d => d);

        // Color legend title
        legendContainer.append("text")
            .attr("class", "legend-title")
            .attr("x", 0)
            .attr("y", 120)
            .attr("font-size", "10px")
            .attr("font-weight", "bold")
            .text("Gehaltslevel (blau):");

        // Create a gradient for the color legend
        const defs = svgElement.append("defs");
        const gradient = defs.append("linearGradient")
            .attr("id", "salary-gradient")
            .attr("x1", "0%")
            .attr("y1", "0%")
            .attr("x2", "100%")
            .attr("y2", "0%");
        
        // Add color stops to the gradient
        const stops = [0, 0.2, 0.4, 0.6, 0.8, 1];
        stops.forEach(stop => {
            gradient.append("stop")
                .attr("offset", `${stop * 100}%`)
                .attr("stop-color", colorScale(stop));
        });
        
        // Draw color legend rectangle
        legendContainer.append("rect")
            .attr("x", 0)
            .attr("y", 130)
            .attr("width", 100)
            .attr("height", 10)
            .attr("rx", 2)
            .attr("ry", 2)
            .attr("fill", "url(#salary-gradient)");

        // Color legend labels
        legendContainer.append("text")
            .attr("x", 0)
            .attr("y", 155)
            .attr("font-size", "9px")
            .text("Niedrig");

        legendContainer.append("text")
            .attr("x", 100)
            .attr("y", 155)
            .attr("font-size", "9px")
            .attr("text-anchor", "end")
            .text("Hoch");
            
        // Add a chart explanation
        legendContainer.append("text")
            .attr("x", 0) 
            .attr("y", 180)
            .attr("font-size", "9px")
            .attr("font-weight", "bold")
            .text("Wie zu lesen:");
            
        // Add explanation text with line breaks
        const explanation = [
            "• X-Achse: Häufigkeit der",
            "   Jobtitel in der Branche", 
            "• Y-Achse: Durchschnittliches",
            "   Gehalt in CHF",
            "• Größe: Zukunftsrelevanz",
            "• Farbe: Gehaltsniveau",
            "",
            "Zukunfts-Score berechnet als:",
            "• Gehalt-Score (normalisiert)",
            "• Häufigkeits-Score (normalisiert)",
            "• Zukunfts-Score = 0.5 × Gehalt +",
            "  0.5 × Häufigkeit"
        ];
        
        explanation.forEach((line, i) => {
            legendContainer.append("text")
                .attr("x", 0)
                .attr("y", 195 + i * 12)
                .attr("font-size", "8px")
                .attr("fill", "#333")
                .text(line);
        });

    });
}

function drawScatterplot(svgElement, containerWidth, containerHeight) {
    // Clear any existing content
    svgElement.selectAll("*").remove();

    const margin = { top: 50, right: 50, bottom: 60, left: 70 };
    const width = containerWidth - margin.left - margin.right;
    const height = containerHeight - margin.top - margin.bottom;

    // Create chart group
    const chartGroup = svgElement.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    // Create tooltip
    const tooltip = d3.select("body").append("div")
        .attr("class", "tooltip")
        .style("opacity", 0);

    // Load and process data
    d3.json("data/d3_full_skill_analysis.json", function(error, rawData) {
        if (error) {
            console.error("Error loading data:", error);
            chartGroup.append("text").text("Error loading data.").attr("x", 10).attr("y", 20).attr("fill", "red");
            return;
        }

        // Data preparation
        let data = rawData.filter(d => d.avg_enrollment > 0 && d.avg_rating > 0 && d.course_count > 0);
        data.forEach(d => {
            d.avg_enrollment = +d.avg_enrollment;
            d.avg_rating = +d.avg_rating;
            d.course_count = +d.course_count;
            d.ratingEnrollmentRatio = d.avg_enrollment > 1 ? d.avg_rating / d.avg_enrollment : 0;
        });

        // Dynamic highlighting logic
        const topN = 10;
        const avgRatingOverall = d3.mean(data, d => d.avg_rating);
        if (avgRatingOverall === undefined) return;

        const aboveAvgRatingSkills = data.filter(d => d.avg_rating > avgRatingOverall);
        aboveAvgRatingSkills.sort((a, b) => b.ratingEnrollmentRatio - a.ratingEnrollmentRatio);
        const topNByRatioAndRating = aboveAvgRatingSkills.slice(0, topN);
        const skillsToHighlight = new Set(topNByRatioAndRating.map(d => d.skill));

        // Scales
        const xMin = d3.min(data, d => d.avg_enrollment) * 0.8;
        const xMax = d3.max(data, d => d.avg_enrollment) * 1.2;
        const xScale = d3.scaleLog()
            .domain([xMin > 0 ? xMin : 1, xMax])
            .range([0, width])
            .nice();

        const yMin = d3.min(data, d => d.avg_rating) * 0.98;
        const yMax = d3.max(data, d => d.avg_rating) * 1.02;
        const yScale = d3.scaleLinear()
            .domain([yMin, yMax])
            .range([height, 0])
            .nice();

        const sizeScale = d3.scaleSqrt()
            .domain([0, d3.max(data, d => d.course_count)])
            .range([2, 25]);

        // Axes
        const xAxisGenerator = d3.axisBottom(xScale).ticks(5, ",.0s");
        const xAxisGroup = chartGroup.append("g")
            .attr("class", "x-axis axis")
            .attr("transform", `translate(0,${height})`)
            .call(xAxisGenerator);

        // Format x-axis labels
        xAxisGroup.selectAll(".tick text").each(function(d) {
            const textElement = d3.select(this);
            const value = d;
            if (value >= 1000) {
                const log = Math.log10(value);
                if (Math.floor(log) === log) {
                    const exponent = log;
                    textElement.text(null);
                    textElement.append("tspan").text("10");
                    textElement.append("tspan")
                        .attr("dy", "-0.6em")
                        .attr("font-size", "0.7em")
                        .text(exponent);
                }
            }
        });

        // Axis labels
        chartGroup.append("text")
            .attr("class", "axis-label")
            .attr("x", width / 2)
            .attr("y", height + margin.bottom - 15)
            .text("Durchschn. Enrollment (log Skala)");

        const yAxis = d3.axisLeft(yScale).ticks(6);
        chartGroup.append("g")
            .attr("class", "y-axis axis")
            .call(yAxis);

        chartGroup.append("text")
            .attr("class", "axis-label")
            .attr("transform", "rotate(-90)")
            .attr("x", -height / 2)
            .attr("y", -margin.left + 20)
            .text("Durchschn. Bewertung");

        // Reference lines
        const avgEnrollment = d3.mean(data, d => d.avg_enrollment);
        const avgRating = d3.mean(data, d => d.avg_rating);

        // Reference lines with labels
        if (avgEnrollment > 0) {
            chartGroup.append("line")
                .attr("class", "ref-line")
                .attr("x1", xScale(avgEnrollment))
                .attr("y1", 0)
                .attr("x2", xScale(avgEnrollment))
                .attr("y2", height);
            
            // Add quadrant labels
            // Top Left
            chartGroup.append("text")
                .attr("class", "quadrant-label")
                .attr("x", xScale(xMin * 2))
                .attr("y", yScale((avgRating + yMax) / 2))
                .attr("text-anchor", "start")
                .attr("font-size", "11px")
                .attr("fill", "#2d3436")
                .attr("opacity", 0.7)
                .text("Hidden Gems");

            // Top Right
            chartGroup.append("text")
                .attr("class", "quadrant-label")
                .attr("x", xScale(xMax / 2))
                .attr("y", yScale((avgRating + yMax) / 2))
                .attr("text-anchor", "middle")
                .attr("font-size", "11px")
                .attr("fill", "#2d3436")
                .attr("opacity", 0.7)
                .text("Established Leaders");

            // Bottom Right
            chartGroup.append("text")
                .attr("class", "quadrant-label")
                .attr("x", xScale(xMax / 2))
                .attr("y", yScale((avgRating + yMin) / 2))
                .attr("text-anchor", "middle")
                .attr("font-size", "11px")
                .attr("fill", "#2d3436")
                .attr("opacity", 0.7)
                .text("Mass Market Skills");

            // Bottom Left
            chartGroup.append("text")
                .attr("class", "quadrant-label")
                .attr("x", xScale(xMin * 2))
                .attr("y", yScale((avgRating + yMin) / 2))
                .attr("text-anchor", "start")
                .attr("font-size", "11px")
                .attr("fill", "#2d3436")
                .attr("opacity", 0.7)
                .text("Neue Skills");

            // Add reference line labels
            chartGroup.append("text")
                .attr("class", "ref-label")
                .attr("x", xScale(avgEnrollment))
                .attr("y", height + 35)
                .attr("text-anchor", "middle")
                .attr("font-size", "10px")
                .attr("fill", "#666")
                .text("Avg.");
        }

        if (avgRating > 0) {
            chartGroup.append("line")
                .attr("class", "ref-line")
                .attr("x1", 0)
                .attr("y1", yScale(avgRating))
                .attr("x2", width)
                .attr("y2", yScale(avgRating));
            
            // Add label for average rating
            chartGroup.append("text")
                .attr("class", "ref-label")
                .attr("x", -5)
                .attr("y", yScale(avgRating))
                .attr("text-anchor", "end")
                .attr("dominant-baseline", "middle")
                .attr("font-size", "10px")
                .attr("fill", "#666")
                .text("Avg.");
        }

        // Bubbles with entrance animation
        const circles = chartGroup.append("g")
            .selectAll("circle")
            .data(data)
            .enter()
            .append("circle")
            .attr("class", "bubble")
            .attr("cx", d => xScale(d.avg_enrollment))
            .attr("cy", d => yScale(d.avg_rating))
            .attr("r", 0) // Start with radius 0 for animation
            .attr("fill", d => skillsToHighlight.has(d.skill) ? "#3498db" : "#b2bec3")
            .attr("opacity", 0) // Start fully transparent
            .attr("stroke", d => skillsToHighlight.has(d.skill) ? "#74b9ff" : "#95a5a6")
            .attr("stroke-width", 0.5);  // thin outline for all circles

        // Add interactivity
        circles
            .on("mouseover", function(d) {
                const tooltipWidth = 200; // Estimated tooltip width
                const windowWidth = window.innerWidth;
                let xPosition = d3.event.pageX + 10;
                
                // Adjust x position if tooltip would overflow window
                if (xPosition + tooltipWidth > windowWidth) {
                    xPosition = d3.event.pageX - tooltipWidth - 10;
                }
                
                tooltip.transition().duration(100).style("opacity", 1);
                tooltip.html(`
                    <strong>${d.skill}</strong>
                    Rating: ${d.avg_rating.toFixed(2)}<br/>
                    Enrollment: ${d3.format(",")(Math.round(d.avg_enrollment))}<br/>
                    Courses: ${d3.format(",")(d.course_count)}<br/>
                    Rating/Enrollment: ${(d.ratingEnrollmentRatio).toFixed(4)}
                `)
                    .style("left", xPosition + "px")
                    .style("top", (d3.event.pageY - 28) + "px");
                d3.select(this).attr("opacity", 0.9).style("stroke-width", 1.5);
            })
            .on("mouseout", function(d) {
                tooltip.transition().duration(200).style("opacity", 0);
                d3.select(this)
                    .attr("opacity", d => skillsToHighlight.has(d.skill) ? 0.8 : 0.3)
                    .attr("stroke-width", 0.5);
            });

        // Animate bubbles
        circles.transition()
            .duration(800)
            .delay((d, i) => i * 3) // Stagger the animations
            .attr("r", d => sizeScale(d.course_count))
            .attr("opacity", d => skillsToHighlight.has(d.skill) ? 0.8 : 0.3);

        // Prepare label positions with smart positioning
        const highlightedData = data.filter(d => skillsToHighlight.has(d.skill));
        
        // Create initial label positions
        const labelData = highlightedData.map(d => ({
            x: xScale(d.avg_enrollment) + sizeScale(d.course_count) + 3,
            y: yScale(d.avg_rating),
            skill: d.skill,
            radius: sizeScale(d.course_count),
            originalX: xScale(d.avg_enrollment),
            originalY: yScale(d.avg_rating)
        }));

        // Simple force-based label placement to avoid overlaps
        for (let i = 0; i < 80; i++) { // increased iterations from 50 to 80
            for (let a = 0; a < labelData.length; a++) {
                for (let b = a + 1; b < labelData.length; b++) {
                    const dx = labelData[b].x - labelData[a].x;
                    const dy = labelData[b].y - labelData[a].y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 65) { // increased minimum distance from 40 to 65
                        // Push labels apart with stronger force
                        const pushX = dx * (65 - dist) / dist * 0.18; // increased push factor from 0.1 to 0.18
                        const pushY = dy * (65 - dist) / dist * 0.18;
                        labelData[a].x -= pushX;
                        labelData[a].y -= pushY;
                        labelData[b].x += pushX;
                        labelData[b].y += pushY;
                    }
                }
                // Keep labels from going too far from their bubbles
                const dx = labelData[a].x - labelData[a].originalX;
                const dy = labelData[a].y - labelData[a].originalY;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > 100) { // increased max distance from 60 to 100
                    labelData[a].x = labelData[a].originalX + (dx * 100 / dist);
                    labelData[a].y = labelData[a].originalY + (dy * 100 / dist);
                }
            }
        }

        // Add connecting lines for labels with animation
        const lineGroup = chartGroup.append("g").attr("class", "label-lines");
        labelData.forEach(d => {
            const dx = d.x - d.originalX;
            const dy = d.y - d.originalY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist > d.radius + 3) {
                lineGroup.append("line")
                    .attr("x1", d.originalX + (dx * d.radius / dist))
                    .attr("y1", d.originalY + (dy * d.radius / dist))
                    .attr("x2", d.x - (dx * 3 / dist))
                    .attr("y2", d.y - (dy * 3 / dist))
                    .attr("stroke", "#666")
                    .attr("stroke-width", 0.5)
                    .attr("opacity", 0)  // Start invisible
                    .transition()
                    .delay(1000)  // Wait for bubbles to appear
                    .duration(600)
                    .attr("opacity", 0.5);  // Fade in
            }
        });

        // Add the labels at their optimized positions with animation
        chartGroup.append("g")
            .attr("class", "highlight-labels")
            .selectAll("text")
            .data(labelData)
            .enter()
            .append("text")
            .attr("class", "highlight-label")
            .attr("x", d => d.x)
            .attr("y", d => d.y)
            .attr("dy", "0.35em")
            .attr("font-size", "9px")
            .attr("fill", "#666")
            .attr("opacity", 0)  // Start invisible
            .text(d => d.skill)
            .transition()
            .delay(1000)  // Wait for bubbles to appear
            .duration(600)
            .attr("opacity", 1);  // Fade in

        // // Callout box
        // const callout = chartGroup.append("g")
        //     .attr("class", "callout")
        //     .attr("transform", `translate(${width/15}, ${height/12})`);

        // callout.append("rect")
        //     .attr("width", 150)
        //     .attr("height", 48)
        //     .attr("fill", "rgba(255, 255, 255, 0.9)")
        //     .attr("stroke", "#666")
        //     .attr("stroke-width", 1)
        //     .attr("rx", 4);

        // callout.append("text")
        //     .attr("x", 8)
        //     .attr("y", 16)
        //     .attr("font-size", "10px")
        //     .text("Red bubbles show skills with");

        // callout.append("text")
        //     .attr("x", 8)
        //     .attr("y", 30)
        //     .attr("font-size", "10px")
        //     .text("high ratings but lower");

        // callout.append("text")
        //     .attr("x", 8)
        //     .attr("y", 44)
        //     .attr("font-size", "10px")
        //     .text("enrollments - potential niches");

        // Legend
        const legend = chartGroup.append("g")
            .attr("class", "legend")
            .attr("transform", `translate(${width - 120}, ${height - 20})`);

        legend.append("circle")
            .attr("cx", 0)
            .attr("cy", 0)
            .attr("r", 4)
            .attr("fill", "#3498db")
            .attr("opacity", 0.7);

        legend.append("text")
            .attr("class", "legend-item")
            .attr("x", 10)
            .attr("y", 0)
            .style("font-size", "12px")
            .attr("dy", "0.35em")
            .text("Wertvolle Niche-Skills");

        // Title
        chartGroup.append("text")
            .attr("x", width / 2)
            .attr("y", 0 - (margin.top / 2))
            .attr("text-anchor", "middle")
            .style("font-size", "18px")
            .style("font-weight", "bold")
            .text("Entdeckung von High-Value Skills in der Digital Economy");
            
        // chartGroup.append("text")
        //     .attr("x", width / 2)
        //     .attr("y", 0 - (margin.top / 2) + 20)
        //     .attr("text-anchor", "middle")
        //     .style("font-size", "12px")
        //     .style("fill", "#666")
        //     .text("Bitte reinzoomen, um die Skills genauer zu untersuchen.");

        // Update axis labels to be more descriptive
        chartGroup.select(".x-axis").selectAll(".axis-label")
            .text("Student Engagement (log scale)");
        
        chartGroup.select(".y-axis").selectAll(".axis-label")
            .text("Kurs-Rating Excellence");
    });
}
